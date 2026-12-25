<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Issue;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Deletes the imported community cases whose answers were taken back and did not return,
 * and the merged copies that only lead to one of them.
 *
 * Everything that is deleted is written to a file first, and --undo puts the newest file back.
 */
class DeleteCases extends Command
{
    protected $signature = 'cases:delete {folder : Folder for the backup, outside the web folder} {--apply : Delete the cases} {--undo : Put the last deleted cases back}';

    protected $description = 'Check, delete or restore the community cases whose answers were taken back';

    /** Tables with rows of a case, in the order in which they can be put back. */
    private const LINKED = ['comments', 'comment_likes', 'comment_reports', 'issue_upvotes', 'issue_assignments'];

    public function handle(): int
    {
        $folder = rtrim((string) $this->argument('folder'), '/');
        if (! str_starts_with($folder, '/') || str_starts_with($folder.'/', base_path().'/') || str_contains($folder, 'public_html') || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: the folder must be a full path outside the website, and --apply and --undo do not go together');

            return self::FAILURE;
        }

        return $this->option('undo') ? $this->restore($folder) : $this->delete($folder, (bool) $this->option('apply'));
    }

    private function delete(string $folder, bool $write): int
    {
        [$cases, $copies, $skipped] = $this->select();
        foreach ($skipped as $reason) {
            $this->line('SKIPPED: '.$reason);
        }
        $ids = $cases->merge($copies);
        $rows = ['issues' => $this->read('issues', 'id', $ids)] + $this->linkedRows($ids);
        $summary = "{$cases->count()} cases without an answer, {$copies->count()} merged copies of them, ".count($rows['comments']).' comments, skipped '.count($skipped).', left '.(Issue::count() - $ids->count());
        if (! $write) {
            $this->line('CHECKED, can be deleted: '.$summary);

            return self::SUCCESS;
        }

        // Nothing is deleted before the file was written and read again
        $file = $folder.'/deleted-cases-'.now()->format('Y-m-d-His').'.json.gz';
        is_dir($folder) || @mkdir($folder, 0700, true);
        $saved = ! file_exists($file) && @file_put_contents($file, gzencode(json_encode($rows, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)));
        if (! $saved || $this->load($file) != $rows) {
            $this->line('REJECTED: the backup could not be written, nothing was deleted');

            return self::FAILURE;
        }
        chmod($file, 0600);

        DB::transaction(function () use ($rows, $ids) {
            foreach (array_reverse(self::LINKED) as $table) {
                $this->remove($table, collect($rows[$table])->pluck('id'));
            }
            // Copies point at the cases, so the links go first
            $ids->chunk(500)->each(fn ($part) => DB::table('issues')->whereIn('id', $part)->update(['merged_into' => null]));
            $this->remove('issues', $ids);
        });
        $this->refresh();
        $this->line('APPLIED: deleted '.$summary.'. Backup: '.basename($file).', '.round(filesize($file) / 1024).' KB');

        return self::SUCCESS;
    }

    /** @return array{0: Collection, 1: Collection, 2: array} ids of the cases, ids of their merged copies, reasons for skipping */
    private function select(): array
    {
        $plan = fn (string $file) => json_decode((string) file_get_contents($file), true);
        $listed = collect($plan(database_path('plans/answer-review-2026-12.json'))['take_back'])->pluck('slug', 'id');
        foreach (glob(database_path('plans/answers-back-*.json')) as $file) {
            $listed = $listed->except(array_column($plan($file)['correct'], 'id'));
        }
        $all = Issue::get(['id', 'slug', 'status', 'is_locked', 'is_pinned', 'merged_into', 'user_id'])->keyBy('id');
        $copiesOf = $all->whereNotNull('merged_into')->groupBy('merged_into');
        // Whatever a visitor wrote stays
        $visited = DB::table('comments')->join('issues', 'issues.id', '=', 'comments.commentable_id')->where('commentable_type', 'Issue')
            ->where(fn ($q) => $q->whereNull('comments.user_id')->orWhereNull('issues.user_id')->orWhereColumn('comments.user_id', '!=', 'issues.user_id'))
            ->pluck('issues.id')->flip();

        [$cases, $copies] = [collect(), collect()];
        $skipped = [];
        foreach ($listed as $id => $slug) {
            $case = $all->get($id);
            if (! $case) {
                continue;
            }
            $group = collect([$case]);
            for ($next = $group; $next->isNotEmpty(); $group = $group->merge($next)) {
                $next = $next->flatMap(fn ($c) => $copiesOf->get($c->id, []))->whereNotIn('id', $group->pluck('id'))->values();
            }
            if ($case->slug !== $slug || ! $case->isUnderReview() || $case->is_pinned) {
                $skipped[] = "{$id} is online again or changed";
            } elseif ($group->contains(fn ($c) => $visited->has($c->id))) {
                $skipped[] = "{$id} has a comment from a visitor";
            } else {
                $cases->push($id);
                $copies = $copies->merge($group->skip(1)->pluck('id'));
            }
        }

        return [$cases, $copies->unique()->values(), $skipped];
    }

    private function linkedRows(Collection $ids): array
    {
        $comments = $this->read('comments', 'commentable_id', $ids, fn ($q) => $q->where('commentable_type', 'Issue'));
        $commentIds = collect($comments)->pluck('id');

        return [
            'comments' => $comments,
            'comment_likes' => $this->read('comment_likes', 'comment_id', $commentIds),
            'comment_reports' => $this->read('comment_reports', 'comment_id', $commentIds),
            'issue_upvotes' => $this->read('issue_upvotes', 'issue_id', $ids),
            'issue_assignments' => $this->read('issue_assignments', 'issue_id', $ids),
        ];
    }

    private function read(string $table, string $column, Collection $ids, ?callable $only = null): array
    {
        if (! Schema::hasTable($table)) {
            return [];
        }

        return $ids->chunk(500)->flatMap(fn ($part) => DB::table($table)->whereIn($column, $part)->when($only, $only)->get())
            ->map(fn ($row) => (array) $row)->sortBy('id')->values()->all();
    }

    private function remove(string $table, Collection $ids): void
    {
        $ids->chunk(500)->each(fn ($part) => DB::table($table)->whereIn('id', $part)->delete());
    }

    private function load(string $file): ?array
    {
        return json_decode((string) gzdecode((string) file_get_contents($file)), true);
    }

    private function restore(string $folder): int
    {
        $files = glob($folder.'/deleted-cases-*.json.gz') ?: [];
        $rows = $files ? $this->load(end($files)) : null;
        $ids = collect($rows['issues'] ?? [])->pluck('id');
        if ($ids->isEmpty() || $this->read('issues', 'id', $ids) || $this->read('issues', 'slug', collect($rows['issues'])->pluck('slug')->filter())) {
            $this->line('REJECTED: no backup, or some of its cases or addresses are in use');

            return self::FAILURE;
        }
        DB::transaction(function () use ($rows) {
            foreach (array_chunk($rows['issues'], 100) as $part) {
                DB::table('issues')->insert(array_map(fn ($row) => ['merged_into' => null] + $row, $part));
            }
            foreach (collect($rows['issues'])->whereNotNull('merged_into')->groupBy('merged_into') as $target => $copies) {
                DB::table('issues')->whereIn('id', $copies->pluck('id'))->update(['merged_into' => $target]);
            }
            foreach (self::LINKED as $table) {
                foreach (array_chunk($rows[$table], 100) as $part) {
                    DB::table($table)->insert($part);
                }
            }
        });
        $this->refresh();
        $this->line("RESTORED: {$ids->count()} cases and ".count($rows['comments']).' comments from '.basename(end($files)));

        return self::SUCCESS;
    }

    private function refresh(): void
    {
        Cache::put('issues.last_updated', now(), now()->addDays(30));
        SitemapController::clearCache();
    }
}
