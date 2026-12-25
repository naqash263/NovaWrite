<?php

namespace Tests\Feature;

use App\Events\NewBlogPost;
use App\Models\Post;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** The weekly article goes live with one command, so the command must refuse what the owner did not agree to. */
class AddPostTest extends TestCase
{
    // Older than any real article, and named in every call, so real plans never get in the way
    private const PLAN = 'blog-2000-01-01';

    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://example.test', 'app.frontend_path' => base_path('../frontend')]);
        Http::preventStrayRequests();
        Http::fake(['*gone.example.org*' => Http::response('', 404), '*shy.example.org*' => Http::response('', 403), '*' => Http::response('ok')]);
        Event::fake([NewBlogPost::class]);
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
        DB::table('users')->insert(['id' => 7, 'name' => 'Naqash Thaheem', 'role' => 'admin']);
        DB::table('categories')->insert(['id' => 2, 'name' => 'Technology']);
        DB::table('posts')->insert(['title' => 'An older article', 'slug' => 'older-article', 'content' => 'x', 'approval_status' => 'approved', 'is_published' => true, 'published_at' => now()->subDays(8), 'created_at' => now()->subDays(8), 'updated_at' => now()->subDays(8)]);
    }

    protected function tearDown(): void
    {
        @unlink(database_path('plans/'.self::PLAN.'.json'));
        parent::tearDown();
    }

    private function article(array $with = []): array
    {
        $links = implode(' ', array_map(fn ($n) => "<a href=\"https://docs{$n}.example.com/page\">source</a>", range(1, 4)));

        return $with + [
            'title' => 'WhatsApp Bots: What to Check First', 'slug' => 'whatsapp-bots-what-to-check', 'excerpt' => 'What to check before you start.', 'category' => 'technology',
            'meta_description' => str_repeat('What to check before you start a WhatsApp bot. ', 3), 'meta_keywords' => 'whatsapp, bot',
            'content' => '<p>Intro</p><h2>The short answer</h2><p>'.str_repeat('Check the rules before you send. ', 120).$links.'</p><p><a href="/blog/2025/11/01/older-article">more</a></p><h2>Start with this today</h2><p><a href="/services/ai-automation">help</a></p>',
        ];
    }

    private function add(array $article, array $options = [])
    {
        file_put_contents(database_path('plans/'.self::PLAN.'.json'), json_encode($article));

        return $this->artisan('posts:add', ['plan' => self::PLAN] + $options);
    }

    public function test_a_checked_article_goes_live_and_can_be_taken_back(): void
    {
        $this->add($this->article())->expectsOutputToContain('CHECKED')->assertSuccessful();
        $this->assertSame(1, Post::count());

        $this->add($this->article(), ['--apply' => true])->expectsOutputToContain('PUBLISHED: https://example.test/blog/'.now()->utc()->format('Y/m/d').'/whatsapp-bots-what-to-check')->assertSuccessful();
        $post = Post::live()->where('slug', 'whatsapp-bots-what-to-check')->firstOrFail();
        $this->assertSame([7, 2], [$post->user_id, $post->category_id]);
        $this->getJson('/api/posts/whatsapp-bots-what-to-check')->assertOk();
        Event::assertDispatchedTimes(NewBlogPost::class, 1);

        // Running it twice must not publish it again
        $this->add($this->article(), ['--apply' => true])->expectsOutputToContain('live already')->assertFailed();

        $this->add($this->article(), ['--undo' => true])->expectsOutputToContain('TAKEN BACK')->assertSuccessful();
        $this->getJson('/api/posts/whatsapp-bots-what-to-check')->assertNotFound();
        $this->add($this->article(), ['--apply' => true])->assertSuccessful();
        $this->assertSame(2, Post::count());

        $post->refresh()->update(['content' => 'Changed in the admin']);
        $this->add($this->article(), ['--undo' => true])->expectsOutputToContain('changed since')->assertFailed();
    }

    public function test_an_article_that_breaks_the_rules_is_refused(): void
    {
        $content = $this->article()['content'];
        foreach ([
            '20 to 60 characters' => ['title' => 'Too short'],
            'another article has the same one' => ['title' => 'An older article'],
            'no year, never used before' => ['slug' => 'whatsapp-bots-2027'],
            '110 to 160' => ['meta_description' => 'Short.'],
            'category: must exist' => ['category' => 'Cooking'],
            '600 to 1500 words' => ['content' => str_replace('Check the rules before you send. ', '', $content)],
            'needs the sections' => ['content' => str_replace('The short answer', 'Summary', $content)],
            'at least four source links' => ['content' => str_replace('https://docs4.', 'http://docs4.', $content)],
            'link to one of our services' => ['content' => str_replace('/services/', '/about/', $content)],
            'unknown article nothing-here' => ['content' => str_replace('older-article', 'nothing-here', $content)],
            'no scripts' => ['content' => $content.'<script>x()</script>'],
            'left-over markup' => ['content' => $content.'<p>As shown [2]</p>'],
            'never happened' => ['content' => $content.'<p>One of our clients saved a lot.</p>'],
            'a source link is dead' => ['content' => str_replace('docs1.example.com', 'gone.example.org', $content)],
        ] as $reason => $with) {
            $this->add($this->article($with), ['--apply' => true])->expectsOutputToContain($reason)->assertFailed();
        }
        // A site that refuses programs is named, but does not stop the article
        $this->add($this->article(['content' => str_replace('docs1.example.com', 'shy.example.org', $content)]))->expectsOutputToContain('LINK 403')->assertSuccessful();
        DB::table('posts')->update(['published_at' => now()->subDays(2)]);
        $this->add($this->article(), ['--apply' => true])->expectsOutputToContain('less than 5 days ago')->assertFailed();
        $this->assertSame(1, Post::count());
        Event::assertNotDispatched(NewBlogPost::class);
    }

    public function test_links_of_a_draft_are_opened_before_anything_is_merged(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'links');
        $check = function (string $lines) use ($file) {
            file_put_contents($file, $lines);

            return $this->artisan('links:check', ['--file' => $file]);
        };
        $check("https://docs1.example.com/a\nhttps://shy.example.org/b\n")->expectsOutputToContain('LINK 403')->assertSuccessful();
        $check("https://gone.example.org/a\n")->expectsOutputToContain('LINK 404')->assertFailed();
        foreach (['http://docs1.example.com/', 'https://127.0.0.1/', 'https://localhost/', ''] as $bad) {
            $check($bad)->expectsOutputToContain('REJECTED')->assertFailed();
        }
        unlink($file);
    }

    public function test_every_weekly_article_in_the_repository_is_complete(): void
    {
        foreach (glob(database_path('plans/blog-*.json')) as $file) {
            $article = json_decode(file_get_contents($file), true);
            $this->assertSame([], array_diff(['title', 'slug', 'excerpt', 'content', 'meta_description', 'meta_keywords', 'category'], array_keys($article)), $file);
        }
        $this->assertTrue(true);
    }
}
