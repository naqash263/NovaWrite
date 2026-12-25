<?php

namespace Tests\Feature;

use App\Models\Issue;
use App\Models\Post;
use App\Services\CasePublisher;
use App\Support\HtmlCleaner;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Nobody reviews the daily case or a scheduled post at the moment it appears, so the rules are tested here. */
class CasePublisherTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://example.test', 'jwt.secret' => str_repeat('s', 64)]);
        $text = fn (Blueprint $t, array $names) => array_map(fn ($name) => $t->text($name)->nullable(), $names);
        Schema::create('users', function (Blueprint $t) use ($text) { $t->id(); $text($t, ['name', 'email', 'role', 'avatar']); $t->timestamps(); });
        Schema::create('api_tokens', function (Blueprint $t) use ($text) { $t->id(); $text($t, ['name', 'token', 'permissions', 'last_used_at', 'expires_at']); $t->integer('user_id'); $t->timestamps(); });
        foreach (['categories', 'tags'] as $table) { Schema::create($table, function (Blueprint $t) { $t->id(); $t->string('name'); $t->timestamps(); }); }
        Schema::create('issue_categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('color')->nullable(); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('post_tag', function (Blueprint $t) { $t->integer('post_id'); $t->integer('tag_id'); });
        Schema::create('posts', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'excerpt', 'content', 'featured_image', 'approval_status', 'rejection_reason', 'approved_at', 'meta_description', 'meta_keywords']); $t->dateTime('published_at')->nullable();
            $t->boolean('is_published'); foreach (['category_id', 'user_id', 'approved_by', 'views'] as $c) { $t->integer($c)->nullable(); } $t->timestamps();
        });
        Schema::create('n8n_configurations', function (Blueprint $t) { $t->id(); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('issues', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'description', 'status', 'priority', 'guest_name', 'guest_email', 'ip_address', 'labels', 'resolution_notes', 'resolved_at']);
            foreach (['user_id', 'category_id', 'assigned_to', 'resolved_by', 'merged_into', 'views_count', 'upvotes_count', 'comments_count', 'is_pinned', 'is_locked'] as $c) { $t->integer($c)->nullable(); }
            $t->timestamps();
        });
        Schema::create('issue_upvotes', function (Blueprint $t) { $t->id(); $t->integer('issue_id'); $t->integer('user_id')->nullable(); $t->string('guest_ip')->nullable(); });
        (require database_path('migrations/2026_12_24_010000_add_research_to_issues_table.php'))->up();
        DB::table('users')->insert(['id' => 1, 'name' => 'Naqash Thaheem', 'role' => 'admin']);
        DB::table('api_tokens')->insert(['user_id' => 1, 'token' => 'admin-token', 'permissions' => '[]']);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Guides']);
        DB::table('issue_categories')->insert(['id' => 10, 'name' => 'Automation', 'is_active' => true]);
        DB::table('issues')->insert(['title' => 'Database backup fails with permission denied error', 'slug' => 'old', 'description' => 'Line one <script>alert(1)</script>', 'status' => 'open', 'views_count' => 0, 'created_at' => now(), 'updated_at' => now()]);

        Http::preventStrayRequests();
        Http::fake([
            'docs.example.com/*' => Http::response('<html><script>var x="hidden words that nobody can read here"</script><p>Respond to the <b>webhook</b> &ldquo;immediately&rdquo; before you do slow work.</p></html>'),
            'forum.example.org/*' => Http::response('<p>The sender gives up after ten seconds and tries again.</p>'),
            // Larger than PHP's pattern limits, as real documentation pages are
            'big.example.org/*' => Http::response('<!doctype html><html><head><script>'.str_repeat('a < b; ', 300000).'</script></head><body><p>Raise the <code>limit</code> above the longest job.</p></body></html>'),
            'raw.example.org/*' => Http::response("if (\$a < \$b) { return; }\n// Release the reserved job after it has expired\n\$x->go();", 200, ['Content-Type' => 'text/plain']),
            'gone.example.org/*' => Http::response('', 404),
        ]);
    }

    private function case(array $with = []): array
    {
        return $with + [
            'title' => 'Webhook sender retries because the workflow answers too late',
            'summary' => 'The sender waits only a few seconds for an answer. Reply with status 200 as soon as the webhook arrives, then run the slow steps, so the sender does not try again and create the same order twice.',
            'category' => 'automation',
            'labels' => ['n8n', 'webhook'],
            'description' => '<p>'.str_repeat('The same order arrives twice. ', 14).'</p><script>alert(1)</script>',
            'solution' => '<h3>Why it happens</h3><p>'.str_repeat('The sender stops waiting and sends it again. ', 20).'[1] [2]</p><h3>Fix it</h3><p onclick="x()">'.str_repeat('Answer first and work later. ', 24).'[3]</p><pre><code>items[1] = 2</code></pre>',
            'sources' => [
                ['title' => 'Webhook guide', 'publisher' => 'Example Docs', 'url' => 'https://docs.example.com/webhooks', 'quote' => 'Respond to the webhook "immediately" before you do slow work'],
                ['title' => 'Webhook limits', 'publisher' => 'Example Docs', 'url' => 'https://docs.example.com/limits', 'quote' => 'webhook “immediately” before you do slow work.'],
                ['title' => 'Why it repeats', 'publisher' => 'Example Forum', 'url' => 'https://forum.example.org/t/1', 'quote' => 'The sender gives up after ten seconds'],
            ],
        ];
    }

    private function problems(array $with = []): string
    {
        return implode("\n", app(CasePublisher::class)->problems($this->case($with)));
    }

    public function test_good_case_is_published_once_a_day_with_clean_text_and_linked_sources(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'case');
        file_put_contents($file, json_encode($this->case()));
        $this->artisan('cases:publish', ['--file' => $file, '--dry-run' => true])->expectsOutputToContain('CHECKED')->assertSuccessful();
        $this->assertSame(1, Issue::count());
        $this->artisan('cases:publish', ['--file' => $file])->expectsOutputToContain('PUBLISHED: https://example.test/community/issues/webhook-sender-retries')->assertSuccessful();
        $this->artisan('cases:publish', ['--file' => $file])->expectsOutputToContain('already published today')->assertFailed();
        unlink($file);

        $issue = Issue::latest('id')->first();
        $this->assertSame(['resolved', 1, 10, 3], [$issue->status, $issue->user_id, $issue->category_id, count($issue->sources)]);
        $this->assertStringContainsString('<a href="#source-1">[1]</a>', $issue->resolution_notes);
        $this->assertStringContainsString('items[1] = 2', $issue->resolution_notes);
        $this->assertStringNotContainsString('onclick', $issue->resolution_notes);
        $this->assertStringNotContainsString('alert', $issue->description);
        $this->assertArrayNotHasKey('quote', $issue->sources[0]);
    }

    public function test_weak_or_invented_cases_are_refused(): void
    {
        $this->assertSame('', $this->problems());
        $source = fn (array $with) => ['sources' => [$with + $this->case()['sources'][0], ...array_slice($this->case()['sources'], 1)]];
        $this->assertSame('', $this->problems($source(['url' => 'https://big.example.org/', 'quote' => 'Raise the limit above the longest job'])));
        $this->assertSame('', $this->problems($source(['url' => 'https://raw.example.org/a.php', 'quote' => 'Release the reserved job after it has expired'])));
        foreach ([
            'quoted words are not on the page' => $source(['quote' => 'This sentence was never written on that page']),
            'source 1: the quoted words' => $source(['quote' => 'hidden words that nobody can read']),
            'did not open (404)' => $source(['url' => 'https://gone.example.org/x']),
            'public https address' => $source(['url' => 'https://127.0.0.1/x']),
            'needs a public https' => $source(['url' => 'http://docs.example.com/webhooks']),
            'cannot be its own source' => $source(['url' => 'https://naqashthaheem.com/blog']),
            '3 to 8 are needed' => ['sources' => array_slice($this->case()['sources'], 1)],
            'never cited in the solution as [3]' => ['solution' => str_replace('[3]', '', $this->case()['solution'])],
            '[9] has no source' => ['solution' => $this->case()['solution'].'<p>[9]</p>'],
            'at least 250 words' => ['solution' => '<h3>a</h3><h3>b</h3>[1][2][3]'],
            'direct answer' => ['summary' => 'Too short.'],
            'remove "our client"' => ['description' => '<p>'.str_repeat('Our client saw this problem. ', 15).'</p>'],
            'too close to an existing case' => ['title' => 'Permission denied error when a database backup fails'],
            'category: must be one of Automation' => ['category' => 'Cooking'],
        ] as $reason => $with) {
            $this->assertStringContainsString($reason, $this->problems($with));
        }
        $this->assertSame(1, Issue::count());
    }

    public function test_diagrams_are_kept_safe_and_refused_when_they_do_not_help(): void
    {
        $figure = fn (string $list, string $caption = '<figcaption>Which case do you have?</figcaption>') => ['solution' => $this->case()['solution'].'<figure class="guide not-prose">'.$caption.$list.'</figure>'];
        $bar = '<li style="--v:63">Before <b>63%</b></li><li class="key" style="--v:95">After <b>95%</b></li>';
        $good = $figure('<ul class="bars" role="list">'.$bar.'</ul>', '<figcaption>Orders that arrive once [2]</figcaption>');
        $this->assertSame('', $this->problems($good));
        $this->assertSame('', $this->problems($figure('<ol class="ladder"><li><b>Is it slow?</b> <em>Yes: answer first.</em></li><li><b>It is fast</b> <em>Look at the log.</em></li></ol>')));
        foreach ([
            'needs class "guide", a figcaption' => $figure('<ol class="flow"><li>a</li><li>b</li></ol>', ''),
            'one list of the class flow' => $figure('<ol class="fancy"><li>a</li><li>b</li></ol>'),
            '2 to 5 parts' => $figure('<ol class="flow">'.str_repeat('<li>a</li>', 6).'</ol>'),
            'numbers need a source' => $figure('<ul class="bars">'.$bar.'</ul>'),
            'at most three diagrams' => ['solution' => $this->case()['solution'].str_repeat('<figure></figure>', 4)],
            'put diagrams into the solution' => ['description' => $this->case()['description'].'<figure></figure>'],
            // Words and sources inside a diagram do not make up for missing text
            'without the diagrams' => ['solution' => '<h3>a</h3><h3>b</h3>[1][2][3]<figure class="guide">'.str_repeat('word ', 300).'</figure>'],
        ] as $reason => $with) {
            $this->assertStringContainsString($reason, $this->problems($with), $reason);
        }

        $issue = app(CasePublisher::class)->publish($this->case($good));
        $this->assertStringContainsString('<ul class="bars" role="list"><li style="--v:63">Before <b>63%</b></li><li class="key" style="--v:95">', $issue->resolution_notes);
        // Only the names and the bar length pass; anything else a visitor could type is dropped
        $this->assertSame('<ol class="flow" role="list"><li>a</li></ol><p>b</p>', HtmlCleaner::clean('<ol class="flow fixed inset-0" style="color:red" id="x"><li class="hidden" style="--v:10;position:fixed" onclick="x()">a</li></ol><p class="guide" style="--v:5">b</p>'));
    }

    public function test_api_sends_cleaned_text_for_what_visitors_type(): void
    {
        $data = $this->getJson('/api/issues/old')->assertOk()->json('data');
        $this->assertSame('<p>Line one &lt;script&gt;alert(1)&lt;/script&gt;</p>', $data['description_html']);
    }

    public function test_scheduled_post_stays_hidden_until_its_time_then_appears_by_itself(): void
    {
        $post = ['title' => 'Later', 'content' => 'x', 'category_id' => 1, 'is_published' => true, 'approval_status' => 'approved', 'published_at' => now()->addDay()->setTimezone('Asia/Dubai')->toIso8601String()];
        $id = $this->withHeader('Authorization', 'Bearer admin-token')->postJson('/api/admin/posts', $post)->assertCreated()->json('id');
        $visible = fn () => [count($this->getJson('/api/posts')->json('data')), $this->getJson('/api/posts/later')->status(), str_contains($this->get('/sitemap-ntw2024.xml')->getContent(), '/later<')];
        $this->assertSame([0, 404, false], $visible());

        $this->travel(25)->hours();
        $this->assertSame([1, 200, true], $visible());

        // Saving other changes keeps the date; moving it to the future hides the post again
        $date = Post::find($id)->published_at;
        $this->putJson("/api/admin/posts/{$id}", ['excerpt' => 'New'] + array_diff_key($post, ['published_at' => 1]))->assertOk();
        $this->assertTrue($date->equalTo(Post::find($id)->published_at));
    }
}
