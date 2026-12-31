<?php

namespace Tests\Feature;

use App\Models\Issue;
use App\Models\Post;
use App\Models\Project;
use App\Models\Workflow;
use App\Support\HtmlCleaner;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Blog posts, workflows and projects reach crawlers as real HTML, and never break the app for visitors. */
class ContentPageTest extends TestCase
{
    private string $frontend;

    protected function setUp(): void
    {
        parent::setUp();
        $this->frontend = sys_get_temp_dir().'/content-page-'.uniqid();
        mkdir($this->frontend.'/prerender', 0777, true);
        $head = '<title>Home</title><meta name="description" content="home"/><meta name="robots" content="index, follow"/><meta property="og:type" content="website"/><meta property="og:title" content="home"/><meta property="og:image" content="default.png"/><meta property="og:image:width" content="1200"/><script type="application/ld+json">{"old":1}</script>';
        file_put_contents($this->frontend.'/index.html', "<html><head>{$head}</head><body><div id=\"root\"></div></body></html>");
        file_put_contents($this->frontend.'/prerender/blog.html', "<html><head>{$head}<link rel=\"canonical\" href=\"https://x/blog\" /><meta property=\"og:url\" content=\"https://x/blog\" /></head><body><div id=\"root\"><div data-prerender><header>nav</header><main><h1>Blog</h1></main><footer>foot</footer></div></div></body></html>");
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://naqashthaheem.com', 'app.frontend_path' => $this->frontend]);

        Schema::create('users', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('email'); $t->timestamps(); });
        foreach (['categories', 'workflow_categories'] as $table) {
            Schema::create($table, function (Blueprint $t) { $t->id(); $t->string('name'); $t->timestamps(); });
        }
        Schema::create('posts', function (Blueprint $t) {
            $t->id();
            foreach (['title', 'slug', 'excerpt', 'content', 'featured_image', 'approval_status', 'access_level', 'meta_description'] as $c) { $t->text($c)->nullable(); }
            $t->integer('category_id')->nullable(); $t->integer('user_id')->nullable(); $t->boolean('is_published')->default(false); $t->timestamp('published_at')->nullable(); $t->timestamps();
        });
        foreach (['workflows' => ['instructions', 'tools', 'benefits', 'tags', 'estimated_time', 'difficulty', 'access_level'], 'projects' => ['technologies', 'features', 'project_url', 'github_url']] as $table => $columns) {
            Schema::create($table, function (Blueprint $t) use ($columns) {
                $t->id();
                foreach (['title', 'slug', 'summary', 'description', 'product_description', 'meta_description', 'seo_title', 'image_url', 'status', ...$columns] as $c) { $t->text($c)->nullable(); }
                $t->integer('workflow_category_id')->nullable(); $t->boolean('is_published')->default(false); $t->timestamp('published_at')->nullable(); $t->timestamps();
            });
        }
        Schema::create('issue_categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->timestamps(); });
        Schema::create('issues', function (Blueprint $t) {
            $t->id();
            foreach (['title', 'slug', 'description', 'summary', 'sources', 'resolution_notes', 'guest_name', 'guest_email'] as $c) { $t->text($c)->nullable(); }
            $t->string('status')->default('resolved'); $t->boolean('is_locked')->default(false);
            foreach (['user_id', 'category_id', 'merged_into'] as $c) { $t->integer($c)->nullable(); }
            $t->timestamps();
        });
        DB::table('users')->insert(['id' => 1, 'name' => 'Naqash', 'email' => 'private@example.com']);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Guides']);
    }

    protected function tearDown(): void
    {
        \Illuminate\Support\Facades\File::deleteDirectory($this->frontend);
        parent::tearDown();
    }

    private function blogPost(array $with = []): Post
    {
        return Post::create($with + ['title' => 'Save $1 & <b>time</b>', 'slug' => 'save-time', 'excerpt' => 'Short intro.', 'content' => '<h1>Inside</h1><p onclick="x()">Körper costs $10 \1</p><script>alert(1)</script><a href="javascript:alert(1)">bad</a><a href="/services">good</a>', 'category_id' => 1, 'user_id' => 1, 'is_published' => true, 'approval_status' => 'approved', 'access_level' => 'public', 'published_at' => '2025-12-20 23:30:00', 'featured_image' => '/api/storage/a.png']);
    }

    public function test_post_has_its_own_metadata_and_text(): void
    {
        $this->blogPost();
        foreach (['/blog/2025/12/20/save-time', '/blog/save-time', '/api/page/blog/2025/12/20/save-time'] as $url) {
            $response = $this->get($url)->assertOk()->assertHeader('Content-Type', 'text/html; charset=utf-8');
            $this->assertStringContainsString('no-cache', $response->headers->get('Cache-Control'));
            $this->assertEmpty($response->headers->getCookies());
            $html = $response->getContent();
            $this->assertStringContainsString('<title>Save $1 &amp; &lt;b&gt;time&lt;/b&gt; | Naqash Thaheem</title>', $html);
            $this->assertStringContainsString('<meta name="description" content="Short intro."', $html);
            $this->assertStringContainsString('<link rel="canonical" href="https://naqashthaheem.com/blog/2025/12/20/save-time"', $html);
            $this->assertStringContainsString('<meta property="og:image" content="https://naqashthaheem.com/api/storage/a.png"', $html);
            $this->assertStringNotContainsString('og:image:width', $html);
            $this->assertSame(1, substr_count($html, '<h1>'));
            $this->assertStringContainsString('<h2>Inside</h2><p>Körper costs $10 \1</p>', $html);
            $this->assertStringContainsString('<a>bad</a><a href="/services">good</a>', $html);
            $this->assertStringContainsString('<header>nav</header>', $html);
            foreach (['alert', 'onclick', '{"old":1}', 'private@example.com'] as $unwanted) {
                $this->assertStringNotContainsString($unwanted, $html);
            }
            preg_match_all('~<script type="application/ld\+json">(.*?)</script>~s', $html, $blocks);
            [$article, $crumbs] = array_map(fn ($json) => json_decode($json, true, 512, JSON_THROW_ON_ERROR), $blocks[1]);
            $this->assertSame(['BlogPosting', 'Save $1 & <b>time</b>', 'Guides', '2025-12-20T23:30:00Z'], [$article['@type'], $article['headline'], $article['articleSection'], $article['datePublished']]);
            $this->assertCount(3, $crumbs['itemListElement']);
        }
    }

    public function test_workflow_and_project_pages(): void
    {
        Workflow::create(['title' => 'Report flow', 'slug' => 'report-flow', 'summary' => 'Weekly reports.', 'description' => '<p>Collects data</p>', 'seo_title' => 'Report flow with Google Ads,', 'tools' => ['"n8n"', 'Gmail'], 'instructions' => "Set up<br>Run", 'is_published' => true, 'status' => 'published', 'published_at' => '2025-12-31 08:00:00']);
        Project::create(['title' => 'POS', 'slug' => 'pos', 'summary' => 'Restaurant POS.', 'description' => '<p>Orders</p>', 'technologies' => ['Laravel'], 'project_url' => 'https://cloudpos4u.com', 'status' => 'completed', 'is_published' => true]);

        $html = $this->get('/workflows/report-flow')->assertOk()->getContent();
        $this->assertStringContainsString('<title>Report flow with Google Ads</title>', $html);
        $this->assertStringContainsString('href="https://naqashthaheem.com/workflows/2025/12/31/report-flow"', $html);
        $this->assertStringContainsString('<ul><li>n8n</li><li>Gmail</li></ul>', $html);

        $html = $this->get('/projects/pos')->assertOk()->getContent();
        $this->assertStringContainsString('<title>POS | Project by Naqash Thaheem</title>', $html);
        $this->assertStringContainsString('<a href="https://cloudpos4u.com">', $html);
    }

    public function test_hidden_and_unknown_pages(): void
    {
        $this->blogPost(['slug' => 'draft', 'is_published' => false]);
        $this->blogPost(['slug' => 'pending', 'approval_status' => 'pending']);
        $this->blogPost(['slug' => 'members', 'access_level' => 'restricted']);
        foreach (['/blog/draft', '/blog/pending', '/blog/nope', '/blog/a/b', '/projects/nope'] as $url) {
            $html = $this->get($url)->assertNotFound()->getContent();
            $this->assertStringContainsString('content="noindex, follow"', $html);
            $this->assertStringContainsString('<div id="root"></div>', $html);
        }
        $html = $this->get('/blog/members')->assertOk()->getContent();
        $this->assertStringNotContainsString('Körper', $html);
    }

    public function test_database_failure_still_serves_the_app(): void
    {
        Schema::drop('posts');
        $this->get('/blog/save-time')->assertOk()->assertSee('<div id="root"></div>', false);
    }

    public function test_sitemap_lists_published_projects(): void
    {
        Project::create(['title' => 'POS', 'slug' => 'pos', 'status' => 'completed', 'is_published' => true]);
        Project::create(['title' => 'Secret', 'slug' => 'secret', 'status' => 'completed', 'is_published' => false]);
        $xml = $this->get('/api/sitemap-ntw2024.xml')->assertOk()->getContent();
        $this->assertStringContainsString('/projects/pos</loc>', $xml);
        $this->assertStringNotContainsString('/projects/secret', $xml);
    }

    public function test_cleaner_handles_broken_markup(): void
    {
        $this->assertSame('', HtmlCleaner::clean(null));
        $this->assertSame('<p>a &lt; b</p><ul><li>one</li><li>two</li></ul>', HtmlCleaner::clean('<div><p>a &lt; b</p><ul><li>one<li>two</ul>'));
        $this->assertSame('<img src="/a.png" alt="x &quot;y&quot;">', HtmlCleaner::clean('<img src="/a.png" onerror="x" alt=\'x "y"\'><iframe src="https://e"></iframe>'));
        foreach (["java\nscript:alert(1)", ' javascript:x', 'data:text/html,x', '//evil.example'] as $url) {
            $this->assertStringNotContainsString('href', HtmlCleaner::clean('<a href="'.$url.'">x</a>'));
        }
    }

    public function test_a_visit_does_not_change_the_date_of_an_article_or_case(): void
    {
        Schema::table('posts', fn (Blueprint $t) => $t->integer('views')->default(0));
        Schema::table('issues', fn (Blueprint $t) => $t->integer('views_count')->default(0));
        $old = '2026-01-02 03:04:05';
        DB::table('posts')->insert(['id' => 900, 'title' => 'A', 'slug' => 'dated', 'content' => 'x', 'is_published' => true, 'approval_status' => 'approved', 'published_at' => $old, 'updated_at' => $old]);
        DB::table('issues')->insert(['id' => 900, 'title' => 'B', 'slug' => 'dated', 'description' => 'x', 'updated_at' => $old]);
        Schema::hasTable('tags') || Schema::create('tags', function (Blueprint $t) { $t->id(); $t->string('name'); });
        Schema::hasTable('post_tag') || Schema::create('post_tag', function (Blueprint $t) { $t->integer('post_id'); $t->integer('tag_id'); });

        $this->getJson('/api/posts/dated')->assertOk();
        \App\Models\Issue::find(900)->incrementViews();

        $this->assertSame([1, $old], [(int) DB::table('posts')->where('id', 900)->value('views'), DB::table('posts')->where('id', 900)->value('updated_at')]);
        $this->assertSame([1, $old], [(int) DB::table('issues')->where('id', 900)->value('views_count'), DB::table('issues')->where('id', 900)->value('updated_at')]);
    }

    public function test_community_cases_reach_crawlers_with_sources_and_without_scripts(): void
    {
        $dates = ['created_at' => now(), 'updated_at' => now()];
        DB::table('issues')->insert(['title' => 'Late webhook', 'slug' => 'late-webhook', 'summary' => 'Answer first.', 'description' => '<p>Slow.</p>', 'resolution_notes' => '<h3>Fix</h3><p>Do it <a href="#source-1">[1]</a></p>', 'status' => 'resolved', 'user_id' => 1,
            'sources' => json_encode([['title' => 'Guide', 'publisher' => 'Docs', 'url' => 'https://docs.example.com/a']])] + $dates);
        DB::table('issues')->insert(['title' => 'Guest question', 'slug' => 'guest-question', 'description' => "Hi <script>alert(1)</script>\n\nBye", 'status' => 'open', 'guest_name' => 'Sam', 'guest_email' => 'sam@example.com'] + $dates);

        $html = $this->get('/api/page/community/issues/late-webhook')->assertOk()->getContent();
        $this->assertStringContainsString('<title>Late webhook - Community Issue | Naqash Thaheem</title>', $html);
        $this->assertStringContainsString('content="Answer first."', $html);
        $this->assertStringContainsString('<li id="source-1"><a href="https://docs.example.com/a">Guide</a>, Docs</li>', $html);
        $this->assertStringContainsString('"@type":"TechArticle"', $html);
        $this->assertStringContainsString('"citation":[{', $html);
        $this->assertStringContainsString('/community/issues/late-webhook"', $html);

        $html = $this->get('/community/issues/2')->assertOk()->getContent();
        $this->assertStringContainsString('"@type":"DiscussionForumPosting"', $html);
        $this->assertStringContainsString('By Sam', $html);
        $this->assertStringNotContainsString('<script>alert', $html);
        $this->assertStringNotContainsString('sam@example.com', $html);
        $this->get('/community/issues/nothing-here')->assertNotFound();
    }

    /** The live rules are written by the deploy script; a rule only in public/.htaccess never reaches the server. */
    public function test_live_and_repository_rewrite_rules_send_the_same_pages_here(): void
    {
        $rules = fn (string $file) => preg_match_all('~^\s*(RewriteRule .* /api/page/\$1 \[L\])$~m', file_get_contents(base_path($file)), $m) ? $m[1] : [];
        $this->assertCount(3, $rules('../frontend/public/.htaccess'));
        $this->assertSame($rules('../frontend/public/.htaccess'), $rules('../scripts/deploy-production.sh'));
    }

    public function test_workflow_cards_are_short_and_large_answers_are_compressed(): void
    {
        Schema::create('workflow_files', function (Blueprint $t) { $t->id(); $t->integer('workflow_id'); $t->integer('file_id')->nullable(); $t->string('display_name')->nullable(); $t->integer('order')->default(0); $t->timestamps(); });
        foreach (range(1, 12) as $n) {
            Workflow::create(['title' => "Flow {$n}", 'slug' => "flow-{$n}", 'summary' => str_repeat('Saves time. ', 40), 'description' => 'Long text', 'instructions' => 'Secret steps', 'status' => 'published', 'is_published' => true, 'published_at' => now(), 'tools' => ['n8n', 'Gmail']]);
        }

        $cards = $this->getJson('/api/workflows?view=cards')->assertOk()->assertHeaderMissing('Content-Encoding');
        $this->assertCount(12, $cards->json());
        $this->assertSame(['n8n', 'Gmail'], $cards->json('0.tools'));
        $this->assertLessThanOrEqual(200, strlen($cards->json('0.summary')));
        $this->assertStringNotContainsString('Secret steps', $cards->getContent());
        $this->assertStringContainsString('Secret steps', $this->getJson('/api/workflows')->getContent());

        $packed = $this->withHeader('Accept-Encoding', 'gzip, br')->get('/api/workflows?view=cards')->assertOk()->assertHeader('Content-Encoding', 'gzip');
        $this->assertStringContainsString('Accept-Encoding', implode(',', $packed->headers->all('Vary')));
        $this->assertSame($cards->json(), json_decode(gzdecode($packed->getContent()), true));
    }

    /** A crawler without JavaScript that starts at the lists must find every article, workflow, project and case. */
    public function test_every_page_can_be_reached_by_links_alone(): void
    {
        foreach (['workflows', 'projects', 'community/issues'] as $list) {
            is_dir(dirname("{$this->frontend}/prerender/{$list}")) || mkdir(dirname("{$this->frontend}/prerender/{$list}"));
            copy($this->frontend.'/prerender/blog.html', "{$this->frontend}/prerender/{$list}.html");
        }
        $expected = [];
        foreach (range(1, 40) as $n) {
            $this->blogPost(['title' => "Topic{$n} report", 'slug' => "post-{$n}", 'content' => '<p>Text</p>', 'published_at' => now()->subDays($n)]);
            $expected[] = '/blog/'.now()->subDays($n)->format('Y/m/d')."/post-{$n}";
            DB::table('issues')->insert(['title' => "Fault{$n} in Docker", 'slug' => "case-{$n}", 'description' => 'It fails.', 'created_at' => now()->subHours($n)]);
            $expected[] = "/community/issues/case-{$n}";
        }
        DB::table('issues')->insert(['title' => 'Taken back', 'slug' => 'taken-back', 'status' => 'closed', 'is_locked' => true, 'created_at' => now()]);
        $this->blogPost(['title' => 'Draft', 'slug' => 'draft-post', 'is_published' => false]);
        foreach (range(1, 3) as $n) {
            Workflow::forceCreate(['title' => "Flow {$n}", 'slug' => "flow-{$n}", 'is_published' => true, 'published_at' => '2025-11-0'.$n]);
            Project::forceCreate(['title' => "Work {$n}", 'slug' => "work-{$n}", 'is_published' => true]);
            array_push($expected, "/workflows/2025/11/0{$n}/flow-{$n}", "/projects/work-{$n}");
        }

        $links = function (string $url) {
            preg_match_all('~<a href="(/(?:blog|workflows|projects|community)[^"#]*)"~', $this->get($url)->assertOk()->getContent(), $found);

            return array_map('html_entity_decode', $found[1]);
        };
        $from = [];
        $open = ['/blog', '/workflows', '/projects', '/api/page/community/issues'];
        for ($i = 0; $i < count($open); $i++) {
            foreach (array_unique($links($open[$i])) as $to) {
                $from[$to][] = $open[$i];
                if (! in_array($to, $open, true)) {
                    $open[] = $to;
                }
            }
        }
        $this->assertSame([], array_values(array_diff($expected, $open)));
        foreach ($expected as $url) {
            // The list and at least one other page
            $this->assertGreaterThan(1, count($from[$url]), $url);
        }
        $this->assertStringNotContainsString('taken-back', implode(' ', $open));
        $this->assertStringNotContainsString('draft-post', implode(' ', $open));
    }

    public function test_pages_of_a_list_have_their_own_address(): void
    {
        foreach (range(1, 10) as $n) {
            $this->blogPost(['title' => "Post {$n}", 'slug' => "post-{$n}", 'published_at' => now()->subDays($n)]);
        }
        $this->get('/blog')->assertOk()->assertSee('canonical" href="https://x/blog"', false)->assertSee('<a href="/blog?page=2">Page 2</a>', false)->assertSee('/post-9"', false)->assertDontSee('/post-10"', false);
        $this->get('/blog?page=2')->assertOk()->assertSee('canonical" href="https://naqashthaheem.com/blog?page=2"', false)->assertSee(' - Page 2</title>', false)->assertSee('/post-10"', false)->assertDontSee('/post-9"', false);
        $this->get('/blog?page=3')->assertNotFound()->assertSee('noindex', false);
    }

    public function test_related_links_fit_the_topic(): void
    {
        $this->blogPost(['title' => 'Power BI security for teams', 'slug' => 'bi-security']);
        $this->blogPost(['title' => 'Row level security in Power BI', 'slug' => 'bi-rls', 'published_at' => '2025-10-01']);
        foreach (range(1, 6) as $n) {
            $this->blogPost(['title' => "Email newsletter tip {$n}", 'slug' => "mail-{$n}", 'published_at' => "2025-11-0{$n}"]);
            DB::table('issues')->insert(['title' => "Docker container {$n} stops", 'slug' => "docker-{$n}", 'created_at' => now()]);
        }
        $this->blogPost(['title' => 'Members only', 'slug' => 'members', 'access_level' => 'private']);
        DB::table('issues')->insert(['title' => 'Power BI security role is not applied', 'slug' => 'bi-case', 'created_at' => now()]);

        $links = $this->getJson('/api/related/blog/bi-security')->assertOk()->json();
        $this->assertSame('/blog/2025/10/01/bi-rls', $links['same'][0]['to']);
        $this->assertSame(['/community/issues/bi-case'], array_column($links['other'], 'to'));
        $this->assertSame('/services/crm-business-systems', $links['service']['to']);
        $this->getJson('/api/related/community/docker-1')->assertJsonPath('service.to', '/services/saas-product-development');
        $this->getJson('/api/related/blog/members')->assertNotFound();
        $this->getJson('/api/related/blog/nothing')->assertNotFound();
        $this->get('/blog/bi-security')->assertSee('<h2>Related articles</h2>', false)->assertSee('/services/crm-business-systems', false)->assertDontSee('/members', false);
    }

    public function test_site_search_finds_public_content_and_puts_title_matches_first(): void
    {
        $this->blogPost(['title' => 'Connect your shop', 'slug' => 'shop', 'excerpt' => 'With a Webhook and email.', 'published_at' => '2026-02-01 10:00:00']);
        $this->blogPost(['title' => 'Webhooks explained', 'slug' => 'webhooks', 'excerpt' => 'AI and CV upload.', 'published_at' => '2026-01-01 10:00:00']);
        $this->blogPost(['title' => 'Webhook draft', 'slug' => 'draft', 'is_published' => false]);
        $this->blogPost(['title' => 'Webhook for members', 'slug' => 'members', 'access_level' => 'private']);
        Issue::create(['title' => 'N8N webhook times out', 'slug' => 'times-out', 'description' => '<p>100% broken</p>']);
        Issue::create(['title' => 'Webhook case that was merged', 'slug' => 'merged'])->forceFill(['merged_into' => 1])->save();
        $urls = fn (string $q) => array_column($this->getJson('/api/search?'.http_build_query(['q' => $q]))->assertOk()->json('data'), 'url');

        $this->assertSame(['/blog/2026/01/01/webhooks', '/blog/2026/02/01/shop', '/community/issues/times-out'], $urls('WEBHOOK'));
        $this->assertSame(['/community/issues/times-out'], $urls('n8n webhook'));
        // "ai" is inside "email", and "%" is a wildcard: neither may match everything
        $this->assertSame(['/blog/2026/01/01/webhooks'], $urls('ai'));
        $this->assertSame([], $urls('%'));
        $this->assertSame([], $urls("' or 1=1"));
        $this->getJson('/api/search')->assertStatus(422);
        $this->getJson('/api/search?q=webhook&suggest=1&limit=1')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.type', 'blog');
    }
}
