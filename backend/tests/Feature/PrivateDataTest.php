<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Public lists once carried authors' emails, visitors' IP addresses and live password-reset codes. */
class PrivateDataTest extends TestCase
{
    private const SECRETS = ['private@example.com', 'guest@example.com', 'reset-code', 'verify-code', '203.0.113.9', 'password_reset', 'verification_token', 'ip_address', 'guest_ip', '"guest_email"', '"role"'];

    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'jwt.secret' => str_repeat('s', 64)]);
        $text = fn (Blueprint $t, array $names) => array_map(fn ($name) => $t->text($name)->nullable(), $names);

        Schema::create('users', function (Blueprint $t) use ($text) {
            $t->id();
            $text($t, ['name', 'email', 'password', 'role', 'avatar', 'google_id', 'email_verification_token', 'password_reset_token', 'password_reset_expires_at']);
            $t->timestamps();
        });
        Schema::create('api_tokens', function (Blueprint $t) use ($text) { $t->id(); $text($t, ['name', 'token', 'permissions', 'last_used_at', 'expires_at']); $t->integer('user_id'); $t->timestamps(); });
        foreach (['categories', 'issue_categories', 'tags'] as $table) {
            Schema::create($table, function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('color')->nullable(); $t->timestamps(); });
        }
        Schema::create('post_tag', function (Blueprint $t) { $t->integer('post_id'); $t->integer('tag_id'); });
        Schema::create('posts', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'excerpt', 'content', 'approval_status', 'published_at']); $t->boolean('is_published'); $t->integer('category_id')->nullable(); $t->integer('user_id'); $t->integer('views')->default(0); $t->timestamps();
        });
        Schema::create('issues', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'description', 'status', 'priority', 'guest_name', 'guest_email', 'ip_address', 'labels', 'resolution_notes', 'resolved_at']);
            foreach (['user_id', 'category_id', 'assigned_to', 'resolved_by', 'merged_into'] as $c) { $t->integer($c)->nullable(); }
            foreach (['views_count', 'upvotes_count', 'comments_count', 'is_pinned', 'is_locked'] as $c) { $t->integer($c)->default(0); }
            $t->timestamps();
        });
        Schema::create('issue_upvotes', function (Blueprint $t) { $t->id(); $t->integer('issue_id'); $t->integer('user_id')->nullable(); $t->string('guest_ip')->nullable(); $t->timestamps(); });
        Schema::create('comments', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['commentable_type', 'content', 'guest_name', 'guest_email', 'ip_address', 'user_agent']);
            foreach (['commentable_id', 'user_id', 'parent_id'] as $c) { $t->integer($c)->nullable(); }
            foreach (['is_approved', 'is_edited', 'likes_count', 'replies_count', 'is_pinned', 'is_spam'] as $c) { $t->integer($c)->default(0); }
            $t->timestamps();
        });
        Schema::create('comment_likes', function (Blueprint $t) { $t->id(); $t->integer('comment_id'); $t->integer('user_id')->nullable(); $t->string('guest_ip')->nullable(); $t->timestamps(); });

        $person = ['email' => 'private@example.com', 'password' => 'x', 'google_id' => 'g', 'email_verification_token' => 'verify-code', 'password_reset_token' => 'reset-code', 'password_reset_expires_at' => now()->addDay()];
        DB::table('users')->insert([['id' => 1, 'name' => 'Owner', 'role' => 'admin'] + $person, ['id' => 2, 'name' => 'Member', 'role' => 'user'] + $person]);
        foreach ([1 => 'admin-token', 2 => 'member-token'] as $id => $token) {
            DB::table('api_tokens')->insert(['user_id' => $id, 'name' => 't', 'token' => $token, 'permissions' => '["admin"]']);
        }
        DB::table('posts')->insert(['id' => 1, 'title' => 'A post', 'slug' => 'a-post', 'content' => 'x', 'approval_status' => 'approved', 'is_published' => true, 'published_at' => now(), 'user_id' => 1, 'created_at' => now(), 'updated_at' => now()]);
        $issue = ['description' => 'x', 'status' => 'open', 'priority' => 'low', 'ip_address' => '203.0.113.9', 'created_at' => now(), 'updated_at' => now()];
        DB::table('issues')->insert(['id' => 1, 'title' => 'By owner', 'slug' => 'by-owner', 'user_id' => 1, 'assigned_to' => 1, 'resolved_by' => 1] + $issue);
        DB::table('issues')->insert(['id' => 2, 'title' => 'By guest', 'slug' => 'by-guest', 'guest_name' => 'Guest', 'guest_email' => 'guest@example.com'] + $issue);
        DB::table('issue_upvotes')->insert(['issue_id' => 1, 'guest_ip' => '203.0.113.9']);
        DB::table('comments')->insert(['id' => 1, 'commentable_type' => 'Issue', 'commentable_id' => 1, 'user_id' => 1, 'content' => 'hi', 'guest_email' => 'guest@example.com', 'ip_address' => '203.0.113.9', 'user_agent' => 'ua', 'is_approved' => 1]);
    }

    public function test_public_answers_carry_names_but_no_private_details(): void
    {
        foreach (['posts', 'posts/a-post', 'posts/latest?since=2020-01-01', 'issues', 'issues/by-owner', 'issues/by-guest', 'comments?commentable_type=Issue&commentable_id=1'] as $path) {
            $body = $this->getJson("/api/{$path}")->assertOk()->getContent();
            $this->assertStringContainsString(str_contains($path, 'by-guest') ? 'Guest' : 'Owner', $body, $path);
            foreach (self::SECRETS as $secret) {
                $this->assertStringNotContainsString($secret, $body, $path);
            }
        }
        $this->getJson('/api/issues/by-guest')->assertJsonPath('data.has_guest_email', true);
        $this->getJson('/api/issues/by-owner')->assertJsonPath('data.has_guest_email', false);
    }

    public function test_user_codes_never_leave_the_server_even_for_the_owner(): void
    {
        $this->assertSame([], array_intersect(['password_reset_token', 'password_reset_expires_at', 'email_verification_token'], array_keys(User::find(1)->toArray())));
    }

    public function test_only_admins_write_content_or_send_email(): void
    {
        $routes = [
            ['POST', 'posts'], ['PUT', 'posts/1'], ['DELETE', 'posts/1'], ['GET', 'admin/posts'], ['POST', 'categories'], ['DELETE', 'categories/1'],
            ['POST', 'tags'], ['DELETE', 'tags/1'], ['GET', 'files'], ['POST', 'files'], ['DELETE', 'files/1'],
            ['POST', 'email/send-template'], ['POST', 'email/send-welcome'], ['POST', 'alerts/critical'], ['GET', 'alerts/recent'],
        ];
        foreach ($routes as [$method, $path]) {
            $this->json($method, "/api/{$path}")->assertUnauthorized();
        }
        foreach ($routes as [$method, $path]) {
            $this->withHeader('Authorization', 'Bearer member-token')->json($method, "/api/{$path}")->assertForbidden();
        }
        $this->assertSame(1, DB::table('posts')->count());
        $this->withHeader('Authorization', 'Bearer admin-token')->getJson('/api/admin/posts')->assertOk();
    }

    public function test_case_cards_are_short_and_need_few_queries(): void
    {
        foreach (range(3, 14) as $id) {
            DB::table('issues')->insert(['id' => $id, 'title' => "Case {$id}", 'slug' => "case-{$id}", 'description' => 'Long problem text', 'status' => 'open', 'comments_count' => 5, 'created_at' => now(), 'updated_at' => now()]);
        }
        DB::table('issue_upvotes')->insert(['issue_id' => 3, 'guest_ip' => '127.0.0.1']);
        DB::table('comments')->insert(['commentable_type' => 'Issue', 'commentable_id' => 3, 'content' => 'x', 'is_approved' => 1]);

        $this->getJson('/api/issues?view=cards')->assertOk(); // corrects the stored comment counts once
        DB::enableQueryLog();
        $cards = collect($this->getJson('/api/issues?view=cards')->assertOk()->assertDontSee('Long problem text')->json('data'))->keyBy('id');
        $this->assertLessThan(12, count(DB::getQueryLog()));
        $this->assertCount(14, $cards);
        $this->assertSame([true, 1], [$cards[3]['is_upvoted'], $cards[3]['comments_count']]);
        $this->assertSame([false, 0], [$cards[4]['is_upvoted'], $cards[4]['comments_count']]);
    }
}
