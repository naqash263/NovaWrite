<?php

namespace Tests\Feature;

use App\Models\Issue;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Hundreds of cases change at once on the live site, so the plan, the checks and the undo are tested here. */
class MergeCasesTest extends TestCase
{
    private const PLAN = 'similar-cases-2026-12';

    private array $plan;

    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->folder = sys_get_temp_dir().'/merge-'.uniqid();
        mkdir($this->folder);
        file_put_contents($this->folder.'/index.html', '<html><head></head><body></body></html>');
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://example.test', 'app.frontend_path' => $this->folder, 'jwt.secret' => str_repeat('s', 64)]);
        $text = fn (Blueprint $t, array $names) => array_map(fn ($name) => $t->text($name)->nullable(), $names);
        Schema::create('users', function (Blueprint $t) use ($text) { $t->id(); $text($t, ['name', 'email', 'role', 'avatar']); $t->timestamps(); });
        Schema::create('issue_categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('color')->nullable(); $t->integer('sort_order')->default(0); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('n8n_configurations', function (Blueprint $t) { $t->id(); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('issue_upvotes', function (Blueprint $t) { $t->id(); $t->integer('issue_id'); $t->integer('user_id')->nullable(); $t->string('guest_ip')->nullable(); });
        Schema::create('comments', function (Blueprint $t) { $t->id(); $t->string('commentable_type'); $t->integer('commentable_id'); $t->integer('user_id')->nullable(); $t->text('content')->nullable(); $t->timestamps(); });
        Schema::create('issues', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'description', 'summary', 'sources', 'status', 'priority', 'guest_name', 'guest_email', 'ip_address', 'labels', 'resolution_notes', 'resolved_at']);
            foreach (['user_id', 'category_id', 'assigned_to', 'resolved_by', 'merged_into', 'views_count', 'upvotes_count', 'comments_count'] as $c) { $t->integer($c)->nullable(); }
            $t->boolean('is_pinned')->default(false); $t->boolean('is_locked')->default(false); $t->timestamps();
        });
        DB::table('users')->insert(['id' => 1, 'name' => 'Naqash Thaheem', 'role' => 'admin']);
        DB::table('issue_categories')->insert(['id' => 10, 'name' => 'Automation', 'is_active' => true]);

        $this->plan = json_decode(file_get_contents(database_path('plans/'.self::PLAN.'.json')), true);
        $row = fn ($case, $status) => ['id' => $case['id'], 'slug' => $case['slug'], 'title' => $case['slug'], 'status' => $status, 'user_id' => 1, 'category_id' => 10, 'created_at' => '2025-12-20 10:00:00', 'updated_at' => '2025-12-20 10:00:00'];
        foreach ($this->plan as $group) {
            DB::table('issues')->insert([$row($group['keep'], 'resolved'), ...array_map(fn ($case) => $row($case, $case['status']), $group['merge'])]);
        }
    }

    protected function tearDown(): void
    {
        unlink($this->folder.'/index.html');
        rmdir($this->folder);
        parent::tearDown();
    }

    private function merge(array $options = []): void
    {
        $this->artisan('cases:merge', ['plan' => self::PLAN] + $options)->assertSuccessful();
    }

    public function test_the_plan_names_every_case_once(): void
    {
        $ids = array_merge(...array_map(fn ($group) => [$group['keep']['id'], ...array_column($group['merge'], 'id')], $this->plan));
        $this->assertSame(count($ids), count(array_unique($ids)));
    }

    public function test_check_changes_nothing_and_undo_restores_everything(): void
    {
        $before = DB::table('issues')->orderBy('id')->get()->toJson();
        $total = array_sum(array_map(fn ($group) => count($group['merge']), $this->plan));

        $this->merge();
        $this->assertSame($before, DB::table('issues')->orderBy('id')->get()->toJson());
        $this->merge(['--apply' => true]);
        $this->assertSame($total, Issue::whereNotNull('merged_into')->where('is_locked', true)->where('status', 'duplicate')->count());
        $this->merge(['--undo' => true]);
        $this->assertSame($before, DB::table('issues')->orderBy('id')->get()->toJson());

        $this->artisan('cases:merge', ['plan' => '../../.env'])->assertFailed();
        $this->artisan('cases:merge', ['plan' => self::PLAN, '--apply' => true, '--undo' => true])->assertFailed();
    }

    public function test_cases_with_a_visitor_comment_or_a_change_are_left_alone(): void
    {
        [$visitor, $own, $edited] = $this->plan[0]['merge'];
        DB::table('comments')->insert([
            ['commentable_type' => 'Issue', 'commentable_id' => $visitor['id'], 'user_id' => null],
            ['commentable_type' => 'Issue', 'commentable_id' => $own['id'], 'user_id' => 1],
        ]);
        DB::table('issues')->where('id', $edited['id'])->update(['status' => 'closed']);
        DB::table('issues')->where('id', $this->plan[1]['keep']['id'])->update(['is_locked' => true]);

        $this->merge(['--apply' => true]);

        $this->assertNull(Issue::find($visitor['id'])->merged_into);
        $this->assertSame($this->plan[0]['keep']['id'], Issue::find($own['id'])->merged_into);
        $this->assertNull(Issue::find($edited['id'])->merged_into);
        $this->assertNull(Issue::find($this->plan[1]['merge'][0]['id'])->merged_into);
    }

    public function test_a_merged_case_sends_visitors_and_search_engines_to_the_kept_case(): void
    {
        ['keep' => $keep, 'merge' => [$merged, $older]] = $this->plan[0];
        DB::table('issues')->where('id', $merged['id'])->update(['merged_into' => $keep['id']]);
        DB::table('issues')->where('id', $older['id'])->update(['merged_into' => $merged['id']]);
        $target = 'https://example.test/community/issues/'.$keep['slug'];

        foreach ([$merged['slug'], $older['slug'], (string) $older['id']] as $address) {
            $this->get('/api/page/community/issues/'.$address)->assertStatus(301)->assertHeader('Location', $target);
        }
        $this->get('/api/page/community/issues/'.$keep['slug'])->assertOk();
        $this->getJson('/api/issues/'.$older['slug'])->assertOk()->assertJsonPath('merged_target.slug', $keep['slug']);
        $this->getJson('/api/issues/'.$keep['slug'])->assertOk()->assertJsonPath('merged_target', null);

        $all = Issue::count();
        $this->getJson('/api/issues')->assertJsonPath('pagination.total', $all);
        $this->getJson('/api/issues?view=cards')->assertJsonPath('pagination.total', $all - 2);
        $this->getJson('/api/issues?hide_merged=1')->assertJsonPath('pagination.total', $all - 2);
        $this->getJson('/api/issues/stats')->assertJsonPath('data.total', $all - 2);
        $this->getJson('/api/issue-categories')->assertJsonPath('data.0.issues_count', $all - 2);

        // Two cases pointing at each other must not loop
        DB::table('issues')->where('id', $keep['id'])->update(['merged_into' => $older['id']]);
        $this->get('/api/page/community/issues/'.$keep['slug'])->assertOk();
    }
}
