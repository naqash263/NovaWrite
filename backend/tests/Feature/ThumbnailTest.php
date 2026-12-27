<?php

namespace Tests\Feature;

use App\Models\Issue;
use App\Models\Post;
use App\Support\Thumbnail;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ThumbnailTest extends TestCase
{
    public function test_the_drawing_uses_what_the_page_shows(): void
    {
        $bars = '<h2>One</h2><figure class="guide"><ul class="bars"><li style="--v:63">Before <b>63%</b></li><li class="key" style="--v:95">With RFID <b>95%</b></li></ul></figure>';
        $page = Thumbnail::describe('Inventory Automation: What It Means', $bars, 'Technology');
        $this->assertSame('Inventory Automation', $page['title']);
        $this->assertSame(['bars', [['Before', '63%', 63.0, false], ['With RFID', '95%', 95.0, true]]], [$page['kind'], $page['items']]);

        $flow = '<ol class="flow"><li><b>1. Old version</b> x</li><li><b>2. Dump</b> x</li><li><b>3. Restore</b> x</li></ol>';
        $this->assertSame(['Old version', 'Dump', 'Restore'], Thumbnail::describe('A title', $flow)['items']);

        // A case keeps its whole title, and labels are better than headings that all cases share
        $case = Thumbnail::describe('Webhook fails: "timeout" after an update', '<h3>Why it happens</h3><h3>Fix it</h3><h3>Check it</h3>', 'Automation', ['n8n', 'ai-agent', 'mysql']);
        $this->assertSame('Webhook fails: "timeout" after an update', $case['title']);
        $this->assertSame(['labels', ['n8n', 'AI agent', 'MySQL']], [$case['kind'], $case['items']]);

        $code = Thumbnail::describe('x', "<pre>docker ps\n\ndocker stop app</pre><pre># check\ndocker logs app</pre>", '', []);
        $this->assertSame(['code', ['docker ps', 'docker stop app', '# check', 'docker logs app']], [$code['kind'], $code['items']]);
    }

    public function test_every_icon_has_its_file(): void
    {
        foreach (array_keys((new \ReflectionClassConstant(Thumbnail::class, 'ICONS'))->getValue()) as $icon) {
            $this->assertFileExists(resource_path("icons/$icon.png"));
        }
    }

    public function test_pictures_are_served_only_for_pages_that_visitors_may_read(): void
    {
        if (! Thumbnail::supported()) {
            $this->markTestSkipped('needs gd');
        }
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array']);
        $this->app->useStoragePath($storage = sys_get_temp_dir().'/thumbs-'.uniqid());
        foreach (['categories', 'issue_categories'] as $table) {
            Schema::create($table, function (Blueprint $t) { $t->id(); $t->string('name'); $t->timestamps(); });
        }
        Schema::create('posts', function (Blueprint $t) {
            $t->id();
            foreach (['title', 'slug', 'content', 'approval_status', 'access_level', 'meta_keywords'] as $c) { $t->text($c)->nullable(); }
            $t->integer('category_id')->nullable(); $t->boolean('is_published')->default(true); $t->timestamp('published_at')->nullable(); $t->timestamps();
        });
        Schema::create('issues', function (Blueprint $t) {
            $t->id();
            foreach (['title', 'slug', 'description', 'summary', 'sources', 'labels', 'resolution_notes', 'guest_email'] as $c) { $t->text($c)->nullable(); }
            $t->string('status')->default('resolved'); $t->boolean('is_locked')->default(false); $t->integer('category_id')->nullable(); $t->integer('merged_into')->nullable(); $t->timestamps();
        });
        $row = ['title' => 'Power BI Gateway', 'slug' => 'a', 'content' => '<h2>Setup</h2><h2>Cost</h2><h2>Modes</h2>', 'approval_status' => 'approved', 'access_level' => 'public', 'is_published' => true];
        DB::table('posts')->insert([$row + ['id' => 1], ['access_level' => 'private', 'id' => 2] + $row, ['is_published' => false, 'id' => 3] + $row]);
        DB::table('issues')->insert(['id' => 5, 'title' => 'Queue job runs twice', 'description' => 'It runs twice.', 'resolution_notes' => '<p>Fix</p>', 'labels' => '["laravel"]']);

        $url = Post::find(1)->thumbnail;
        $this->assertMatchesRegularExpression('~^/api/thumbs/post/1-[0-9a-f]{10}\.webp$~', $url);
        foreach (['' => 1200, '-s' => 640, '-art' => 1200] as $variant => $width) {
            $response = $this->get(str_replace('.webp', "$variant.webp", $url))->assertOk()->assertHeader('Content-Type', 'image/webp');
            $this->assertStringContainsString('immutable', $response->headers->get('Cache-Control'));
            $this->assertSame($width, getimagesize($response->baseResponse->getFile()->getPathname())[0]);
        }
        $this->get(Issue::find(5)->thumbnail)->assertOk();

        // An address from before a change leads to the current picture
        $this->get('/api/thumbs/post/1-0123456789-s.webp')->assertRedirect(str_replace('.webp', '-s.webp', $url));
        DB::table('posts')->where('id', 1)->update(['title' => 'Power BI Gateway in 2027']);
        $this->get(Post::find(1)->thumbnail)->assertOk();
        $this->assertCount(1, glob("$storage/app/thumbs/post-1-*"));

        $this->get(Post::find(2)->thumbnail)->assertNotFound();
        $this->get(Post::find(3)->thumbnail)->assertNotFound();
        $this->get('/api/thumbs/post/99-0123456789.webp')->assertNotFound();
        $this->get('/api/thumbs/user/1-0123456789.webp')->assertNotFound();
        File::deleteDirectory($storage);
    }
}
