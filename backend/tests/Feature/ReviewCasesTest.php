<?php

namespace Tests\Feature;

use App\Models\Issue;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Changes most community cases at once on the live site, so the plan, the checks and the undo are tested here. */
class ReviewCasesTest extends TestCase
{
    private const PLAN = 'answer-review-2026-12';

    private array $plan;

    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->folder = sys_get_temp_dir().'/review-'.uniqid();
        mkdir($this->folder.'/prerender', 0777, true);
        $html = '<html><head><title>x</title><meta name="robots" content="index, follow" /><meta name="description" content="" /></head><body><main>x</main></body></html>';
        file_put_contents($this->folder.'/index.html', $html);
        file_put_contents($this->folder.'/prerender/blog.html', $html);
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'app.url' => 'https://example.test', 'app.frontend_path' => $this->folder, 'jwt.secret' => str_repeat('s', 64)]);
        $text = fn (Blueprint $t, array $names) => array_map(fn ($name) => $t->text($name)->nullable(), $names);
        Schema::create('users', function (Blueprint $t) use ($text) { $t->id(); $text($t, ['name', 'email', 'role', 'avatar']); $t->timestamps(); });
        Schema::create('issue_categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('color')->nullable(); $t->integer('sort_order')->default(0); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('n8n_configurations', function (Blueprint $t) { $t->id(); $t->boolean('is_active'); $t->timestamps(); });
        Schema::create('issue_upvotes', function (Blueprint $t) { $t->id(); $t->integer('issue_id'); $t->integer('user_id')->nullable(); $t->string('guest_ip')->nullable(); });
        Schema::create('comments', function (Blueprint $t) { $t->id(); $t->string('commentable_type'); $t->integer('commentable_id'); $t->integer('user_id')->nullable(); $t->boolean('is_approved')->default(true); $t->text('content')->nullable(); $t->timestamps(); });
        Schema::create('issues', function (Blueprint $t) use ($text) {
            $t->id(); $text($t, ['title', 'slug', 'description', 'summary', 'sources', 'status', 'priority', 'guest_name', 'guest_email', 'ip_address', 'labels', 'resolution_notes', 'resolved_at']);
            foreach (['user_id', 'category_id', 'assigned_to', 'resolved_by', 'merged_into', 'views_count', 'upvotes_count', 'comments_count'] as $c) { $t->integer($c)->nullable(); }
            $t->boolean('is_pinned')->default(false); $t->boolean('is_locked')->default(false); $t->timestamps();
        });
        DB::table('users')->insert(['id' => 1, 'name' => 'Naqash Thaheem', 'role' => 'admin']);
        DB::table('issue_categories')->insert(['id' => 10, 'name' => 'Automation', 'is_active' => true]);
        $this->plan = json_decode(file_get_contents(database_path('plans/'.self::PLAN.'.json')), true);
        $row = fn ($case, $status, $answer) => ['id' => $case['id'], 'slug' => $case['slug'], 'title' => $case['slug'], 'description' => 'It fails.', 'status' => $status, 'resolution_notes' => $answer, 'user_id' => 1, 'category_id' => 10, 'created_at' => '2025-12-20 10:00:00', 'updated_at' => '2025-12-20 10:00:00'];
        foreach ($this->plan['correct'] as $case) { DB::table('issues')->insert($row($case, 'resolved', $case['old'])); }
        foreach (array_chunk($this->plan['take_back'], 200) as $part) { DB::table('issues')->insert(array_map(fn ($case) => $row($case, $case['status'], 'Faulty advice'), $part)); }
        DB::table('issues')->insert($row(['id' => 999999, 'slug' => 'good-case'], 'resolved', 'Good advice'));
        Http::preventStrayRequests();
        Http::fake(['*' => Http::response('ok')]);
    }

    protected function tearDown(): void
    {
        array_map('unlink', [$this->folder.'/index.html', $this->folder.'/prerender/blog.html']);
        rmdir($this->folder.'/prerender');
        rmdir($this->folder);
        parent::tearDown();
    }

    private function review(array $options = []): void
    {
        $this->artisan('cases:review', ['plan' => self::PLAN] + $options)->assertSuccessful();
    }

    private function rows(): array
    {
        return DB::table('issues')->orderBy('id')->get(['id', 'status', 'is_locked', 'merged_into', 'resolution_notes'])->map(fn ($r) => (array) $r)->all();
    }

    public function test_check_changes_nothing_and_undo_restores_every_answer(): void
    {
        $ids = [...array_column($this->plan['correct'], 'id'), ...array_column($this->plan['take_back'], 'id')];
        $this->assertSame(count($ids), count(array_unique($ids)));
        $before = $this->rows();

        $this->review();
        $this->assertSame($before, $this->rows());
        $this->review(['--apply' => true]);
        $this->assertSame(count($this->plan['take_back']), Issue::where('status', 'closed')->where('is_locked', true)->count());
        $this->assertSame(count($this->plan['correct']) + 1, Issue::listed()->count());
        $this->review(['--undo' => true]);
        $this->assertSame($before, $this->rows());
        $this->artisan('cases:review', ['plan' => '../../.env'])->assertFailed();
    }

    public function test_corrected_answers_are_clean_html_and_keep_their_code(): void
    {
        $this->review(['--apply' => true]);
        foreach ($this->plan['correct'] as $row) {
            $answer = Issue::find($row['id'])->resolution_notes;
            $this->assertStringContainsString('<h3>', $answer, $row['slug']);
            $this->assertStringContainsString('corrected in December 2026', $answer);
            $this->assertSame(substr_count($row['answer'], '<pre>'), substr_count($answer, '<pre>'));
            $this->assertDoesNotMatchRegularExpression('/`|\*\*/', $answer, $row['slug']);
        }
    }

    public function test_an_answer_taken_back_is_not_shown_listed_or_indexed(): void
    {
        $slug = $this->plan['take_back'][0]['slug'];
        $this->get('/api/page/community/issues/'.$slug)->assertOk()->assertSee('content="index, follow', false);

        $this->review(['--apply' => true]);

        $page = $this->get('/api/page/community/issues/'.$slug)->assertOk()->getContent();
        $this->assertStringContainsString('content="noindex, follow"', $page);
        $this->assertStringContainsString('was taken back', $page);
        $this->assertStringNotContainsString('Faulty advice', $page);
        $answer = $this->getJson('/api/issues/'.$slug)->assertOk()->assertJsonPath('under_review', true);
        $this->assertStringNotContainsString('Faulty advice', $answer->getContent());
        $this->getJson('/api/issues/good-case')->assertJsonPath('under_review', false)->assertJsonPath('data.resolution_notes', 'Good advice');
        $kept = count($this->plan['correct']) + 1;
        $this->getJson('/api/issues?view=cards')->assertJsonPath('pagination.total', $kept);
        $this->getJson('/api/issues/stats')->assertJsonPath('data.total', $kept);
        $this->getJson('/api/issue-categories')->assertJsonPath('data.0.issues_count', $kept);
    }

    #[\PHPUnit\Framework\Attributes\TestWith(['answers-back-1'])]
    #[\PHPUnit\Framework\Attributes\TestWith(['answers-back-2'])]
    public function test_a_case_comes_back_with_a_new_answer(string $plan): void
    {
        $back = json_decode(file_get_contents(database_path("plans/{$plan}.json")), true)['correct'];
        $this->review(['--apply' => true]);
        foreach ($back as $row) {
            DB::table('issues')->where('id', $row['id'])->update(['resolution_notes' => $row['old']]);
        }
        $listed = Issue::listed()->count();
        $before = $this->rows();
        $run = fn (array $options = []) => $this->artisan('cases:review', ['plan' => $plan] + $options);

        Http::swap(new \Illuminate\Http\Client\Factory);
        Http::fake([parse_url($back[0]['link'], PHP_URL_HOST).'/*' => Http::response('', 404), '*' => Http::response('<p>Nothing useful</p>')]);
        $run()->expectsOutputToContain('LINK 404')->expectsOutputToContain('LINK without')->assertSuccessful();
        $this->assertSame($before, $this->rows());

        $run(['--apply' => true])->assertSuccessful();
        $this->assertSame($listed + count($back), Issue::listed()->count());
        foreach ($back as $row) {
            $case = Issue::find($row['id']);
            $this->assertSame('resolved', $case->status);
            $this->assertStringContainsString('<h3>', $case->resolution_notes);
            $this->assertSame(substr_count($row['answer'], '<pre>'), substr_count($case->resolution_notes, '<pre>'));
            $this->assertDoesNotMatchRegularExpression('/`|\*\*/', preg_replace('~<pre>.*?</pre>~s', '', $case->resolution_notes), $row['slug']);
        }
        $this->get('/api/page/community/issues/'.$back[0]['slug'])->assertOk()->assertSee('content="index, follow', false)->assertSee('<h2>Solution</h2>', false);
        $run(['--undo' => true])->assertSuccessful();
        $this->assertSame($before, $this->rows());
    }

    public function test_added_diagrams_leave_every_word_of_the_answer_alone(): void
    {
        foreach (glob(database_path('plans/case-visuals-*.json')) as $file) {
            $rows = json_decode(file_get_contents($file), true)['correct'];
            foreach ($rows as $row) {
                $this->assertSame($row['old'], preg_replace('~<figure class="guide.*?</figure>~s', '', $row['answer']), $row['slug']);
                DB::table('issues')->insert(['id' => $row['id'], 'slug' => $row['slug'], 'title' => $row['slug'], 'description' => 'x', 'status' => 'resolved', 'resolution_notes' => $row['old'], 'user_id' => 1, 'category_id' => 10, 'created_at' => now(), 'updated_at' => now()]);
            }
            $this->artisan('cases:review', ['plan' => basename($file, '.json'), '--apply' => true])->expectsOutputToContain('skipped 0')->assertSuccessful();
            foreach ($rows as $row) {
                // The server's cleaner must not have dropped anything, and no "corrected" note is added
                $this->assertSame($row['answer'], Issue::find($row['id'])->resolution_notes);
            }
        }
    }

    public function test_only_comments_from_the_import_are_hidden_and_changed_cases_are_left_alone(): void
    {
        $comment = fn ($user, $date) => ['commentable_type' => 'Issue', 'commentable_id' => 999999, 'user_id' => $user, 'created_at' => $date, 'updated_at' => $date];
        DB::table('comments')->insert([$comment(1, '2025-12-27 10:00:00'), $comment(null, '2025-12-27 10:00:00'), $comment(2, '2025-12-27 10:00:00'), $comment(1, '2026-12-20 10:00:00')]);
        [$edited, $changed] = [$this->plan['correct'][0]['id'], $this->plan['take_back'][0]['id']];
        DB::table('issues')->where('id', $edited)->update(['resolution_notes' => 'Edited by hand']);
        DB::table('issues')->where('id', $changed)->update(['status' => 'in_progress']);

        $this->review(['--apply' => true]);

        $this->assertSame([2, 3, 4], DB::table('comments')->where('is_approved', true)->orderBy('id')->pluck('id')->all());
        $this->getJson('/api/issues/good-case')->assertJsonPath('data.comments_count', 3);
        $this->assertSame('Edited by hand', Issue::find($edited)->resolution_notes);
        $this->assertSame('in_progress', Issue::find($changed)->status);
        $this->review(['--undo' => true]);
        $this->assertSame(4, DB::table('comments')->where('is_approved', true)->count());
    }

    public function test_cases_without_an_answer_are_deleted_with_their_copies_and_can_be_put_back(): void
    {
        $this->review(['--apply' => true]);
        $back = array_merge(...array_map(fn ($file) => json_decode(file_get_contents($file), true)['correct'], glob(database_path('plans/answers-back-*.json'))));
        DB::table('issues')->whereIn('id', array_column($back, 'id'))->update(['status' => 'resolved', 'is_locked' => false]);
        $off = array_values(array_diff(array_column($this->plan['take_back'], 'id'), array_column($back, 'id')));
        [$first, $second, $third] = $off;
        $copy = fn ($id, $target) => DB::table('issues')->insert(['id' => $id, 'slug' => 'copy-'.$id, 'title' => 'Copy', 'user_id' => 1, 'status' => 'duplicate', 'is_locked' => true, 'merged_into' => $target]);
        $copy(900001, $first);
        $copy(900002, 900001); // a copy of a copy
        $copy(900003, 999999); // leads to a good case
        $copy(900004, $second);
        $comment = fn ($id, $case, $user) => DB::table('comments')->insert(['id' => $id, 'commentable_type' => 'Issue', 'commentable_id' => $case, 'user_id' => $user, 'content' => 'Text']);
        $comment(1, $first, 1);
        $comment(2, 900004, null); // a visitor wrote under the copy: the whole group stays
        $comment(3, 999999, 1);
        DB::table('comments')->insert(['id' => 4, 'commentable_type' => 'Post', 'commentable_id' => $first, 'user_id' => 1, 'content' => 'About an article']);
        DB::table('issue_upvotes')->insert(['issue_id' => $third, 'user_id' => 1]);
        $all = fn () => array_map(fn ($table) => DB::table($table)->orderBy('id')->get()->map(fn ($r) => (array) $r)->all(), ['issues', 'comments', 'issue_upvotes']);
        $before = $all();
        $folder = sys_get_temp_dir().'/cases-'.uniqid();
        $run = fn (array $options = []) => $this->artisan('cases:delete', ['folder' => $folder] + $options);
        $goes = count($off) - 1;

        $run()->expectsOutputToContain("can be deleted: {$goes} cases without an answer, 2 merged copies of them, 1 comments, skipped 1")->assertSuccessful();
        $this->assertSame($before, $all());
        $this->assertDirectoryDoesNotExist($folder);
        $this->artisan('cases:delete', ['folder' => base_path('storage'), '--apply' => true])->assertFailed();
        $this->artisan('cases:delete', ['folder' => '/dev/null/no', '--apply' => true])->assertFailed();
        $this->assertSame($before, $all());

        $listed = Issue::listed()->count();
        $run(['--apply' => true])->expectsOutputToContain("deleted {$goes} cases")->assertSuccessful();
        $this->assertSame($listed, Issue::listed()->count());
        $this->assertSame([$second], Issue::where('status', 'closed')->pluck('id')->all());
        $this->assertSame([900003, 900004], Issue::whereNotNull('merged_into')->orderBy('id')->pluck('id')->all());
        $this->assertSame([2, 3, 4], DB::table('comments')->orderBy('id')->pluck('id')->all());
        $this->get('/api/page/community/issues/'.collect($this->plan['take_back'])->firstWhere('id', $first)['slug'])->assertNotFound()->assertSee('noindex', false);
        $this->get('/api/page/community/issues/'.$back[0]['slug'])->assertOk();

        $run(['--undo' => true])->assertSuccessful();
        $this->assertEquals($before, $all());
        $run(['--undo' => true])->assertFailed();
        array_map('unlink', glob($folder.'/*'));
        rmdir($folder);
    }
}
