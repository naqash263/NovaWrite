<?php

namespace Tests\Feature;

use App\Models\Post;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** The plan changes many live articles at once: nothing may be lost, and old addresses must keep working. */
class UpdatePostsTest extends TestCase
{
    private array $plan;

    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://example.test', 'app.frontend_path' => base_path('../frontend')]);
        Http::preventStrayRequests();
        Http::fake(['*hubspot.com*' => Http::response('', 404), '*' => Http::response('ok')]);
        Schema::create('users', function (Blueprint $t) { $t->id(); foreach (['name', 'email', 'role', 'avatar'] as $c) { $t->string($c)->nullable(); } $t->timestamps(); });
        Schema::create('categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->timestamps(); });
        Schema::create('tags', function (Blueprint $t) { $t->id(); $t->string('name'); });
        Schema::create('post_tag', function (Blueprint $t) { $t->integer('post_id'); $t->integer('tag_id'); });
        Schema::create('posts', function (Blueprint $t) {
            $t->id();
            foreach (['title', 'slug', 'excerpt', 'content', 'featured_image', 'approval_status', 'access_level', 'meta_description', 'meta_keywords'] as $c) { $t->text($c)->nullable(); }
            foreach (['category_id', 'user_id', 'views'] as $c) { $t->integer($c)->nullable(); }
            $t->boolean('is_published')->default(true); $t->timestamp('published_at')->nullable(); $t->timestamps();
        });
        $this->plan = json_decode(file_get_contents(database_path('plans/articles-2027.json')), true)['posts'];
        // The kept lead scoring article keeps its address, which the plan does not repeat
        $slugs = [196 => 'how-to-build-a-complete-lead-scoring-system', 133 => 'small-business-automation-boost-efficiency-with-workflow-automation', 199 => 'n8n-setup-tutorial-beginners-guide-to-workflows'];
        $redirects = $this->redirects();
        foreach ($this->plan as $row) {
            $slug = $slugs[$row['id']] ?? null;
            DB::table('posts')->insert($row['old'] + ['id' => $row['id'], 'slug' => $slug ?? 'post-'.$row['id'], 'title' => 'Title', 'content' => '<p>Text</p>', 'approval_status' => 'approved', 'access_level' => 'public', 'published_at' => '2025-11-01 10:00:00', 'created_at' => '2025-11-01 10:00:00', 'updated_at' => '2025-11-01 10:00:00']);
        }
        // Posts taken offline are found by the addresses that no other post has
        $free = array_values(array_diff(array_keys($redirects), DB::table('posts')->pluck('slug')->all()));
        foreach (array_filter($this->plan, fn ($row) => isset($row['new']['is_published'])) as $row) {
            DB::table('posts')->where('id', $row['id'])->update(['slug' => array_shift($free)]);
        }
    }

    /** Those of the first plan; test_every_moved_address_is_redirected covers the later ones. */
    private function redirects(): array
    {
        return array_slice(json_decode(file_get_contents(resource_path('post-redirects.json')), true), 0, 12);
    }

    private function rows(): array
    {
        return DB::table('posts')->orderBy('id')->get(['id', 'title', 'slug', 'excerpt', 'content', 'featured_image', 'meta_description', 'meta_keywords', 'is_published'])->map(fn ($r) => (array) $r)->all();
    }

    public function test_check_changes_nothing_and_undo_restores_everything(): void
    {
        $before = $this->rows();
        $run = fn (array $options = []) => $this->artisan('posts:update', ['plan' => 'articles-2027'] + $options)->assertSuccessful();
        $count = count($this->plan);

        $run()->expectsOutputToContain('LINK 404: 196 https://knowledge.hubspot.com')->expectsOutputToContain("CHECKED: {$count} posts, skipped 0");
        $this->assertSame($before, $this->rows());
        $run(['--apply' => true])->expectsOutputToContain("APPLIED: {$count} posts, skipped 0");
        foreach ($this->plan as $row) {
            foreach ($row['new'] as $field => $value) {
                $this->assertSame($value, Post::find($row['id'])->$field);
            }
        }
        $run(['--undo' => true]);
        $this->assertSame($before, $this->rows());
        $this->artisan('posts:update', ['plan' => '../../.env'])->assertFailed();
    }

    public function test_an_article_that_was_edited_since_is_left_alone(): void
    {
        DB::table('posts')->where('id', 201)->update(['title' => 'Edited by hand']);
        $this->artisan('posts:update', ['plan' => 'articles-2027', '--apply' => true])->expectsOutputToContain('SKIPPED: 201')->assertSuccessful();
        $this->assertSame('Edited by hand', Post::find(201)->title);
    }

    public function test_old_addresses_lead_to_the_article_that_replaced_them(): void
    {
        file_exists(base_path('../frontend/index.html')) || $this->markTestSkipped('no frontend');
        $old = array_key_first($this->redirects());
        $this->get('/blog/2025/11/01/'.$old)->assertOk();
        $this->artisan('posts:update', ['plan' => 'articles-2027', '--apply' => true])->assertSuccessful();
        foreach ($this->redirects() as $from => $to) {
            $this->get('/blog/2025/11/01/'.$from)->assertStatus(301)->assertRedirect("https://example.test/blog/2025/11/01/{$to}");
            $this->getJson('/api/posts/'.$from)->assertNotFound()->assertJsonPath('redirect_to', $to);
            $this->get('/blog/2025/11/01/'.$to)->assertOk();
        }
        $this->get('/blog/never-existed')->assertNotFound();
        $this->getJson('/api/posts/never-existed')->assertNotFound()->assertJsonPath('redirect_to', null);
    }

    public function test_new_texts_are_clean_and_their_internal_links_exist(): void
    {
        $new = array_column($this->plan, 'new', 'id');
        foreach ([124, 133, 199, 201] as $id) {
            $html = $new[$id]['content'];
            $this->assertDoesNotMatchRegularExpression('/\*\*|`|\]\(|(^|>)#+ /', preg_replace('~<pre>.*?</pre>~s', '', $html), (string) $id);
            preg_match_all('~href="(/blog/[^"]+)"~', $html, $links);
            foreach ($links[1] as $link) {
                $this->assertArrayNotHasKey(basename($link), $this->redirects(), $link);
            }
        }
        foreach ($new as $id => $row) {
            $this->assertLessThanOrEqual(160, mb_strlen($row['meta_description'] ?? ''), (string) $id);
        }
    }

    public function test_every_moved_address_is_redirected_and_no_plan_is_cut_short(): void
    {
        $redirects = json_decode(file_get_contents(resource_path('post-redirects.json')), true);
        foreach (glob(database_path('plans/articles-*.json')) as $file) {
            foreach (json_decode(file_get_contents($file), true)['posts'] as $row) {
                $this->assertSame(array_keys($row['old']), array_keys($row['new']), basename($file).' '.$row['id']);
                if (isset($row['new']['slug'])) {
                    $this->assertSame($row['new']['slug'], $redirects[$row['old']['slug']] ?? null, $row['old']['slug']);
                }
                if (isset($row['new']['content'])) {
                    $this->assertDoesNotMatchRegularExpression('/\*\*|\]\(|<p>#|<p>\|/', $row['new']['content'], (string) $row['id']);
                }
            }
        }
        // No chains: an old address leads straight to a page
        $this->assertSame([], array_values(array_intersect($redirects, array_keys($redirects))));
    }
}
