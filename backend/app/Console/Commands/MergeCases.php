<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Comment;
use App\Models\Issue;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Points repeated community cases at the best case of their group, from a reviewed plan in database/plans.
 *
 * Nothing is deleted: the case keeps its text and comments, and its page sends visitors to the kept case.
 * The plan holds each case's earlier status, so --undo needs no other backup.
 */
class MergeCases extends Command
{
    protected $signature = 'cases:merge {plan : File name in database/plans, without .json} {--apply : Write the changes} {--undo : Reverse them}';

    protected $description = 'Check, apply or undo a reviewed plan that merges repeated community cases';

    public function handle(): int
    {
        $name = (string) $this->argument('plan');
        $plan = preg_match('/^[a-z0-9-]+$/', $name) ? json_decode((string) @file_get_contents(database_path("plans/{$name}.json")), true) : null;
        if (! is_array($plan) || ! $plan || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: no such plan, or both --apply and --undo');

            return self::FAILURE;
        }

        [$done, $skipped] = DB::transaction(fn () => $this->option('undo') ? $this->undo($plan) : $this->merge($plan, (bool) $this->option('apply')));

        foreach ($skipped as $reason) {
            $this->line('SKIPPED: '.$reason);
        }
        if ($this->option('apply') || $this->option('undo')) {
            Cache::put('issues.last_updated', now(), now()->addDays(30));
            SitemapController::clearCache();
        }
        $word = $this->option('undo') ? 'RESTORED' : ($this->option('apply') ? 'MERGED' : 'CHECKED, can be merged');
        $this->line("{$word}: {$done} cases in ".count($plan).' groups, skipped '.count($skipped));

        return self::SUCCESS;
    }

    private function merge(array $plan, bool $write): array
    {
        $done = 0;
        $skipped = [];
        $ids = array_merge(...array_map(fn ($group) => [$group['keep']['id'], ...array_column($group['merge'], 'id')], $plan));
        $cases = Issue::whereIn('id', $ids)->get()->keyBy('id');
        $comments = Comment::where('commentable_type', 'Issue')->whereIn('commentable_id', $ids)->get(['commentable_id', 'user_id'])->groupBy('commentable_id');

        foreach ($plan as $group) {
            $keep = $cases->get($group['keep']['id']);
            $keepOk = $keep && $keep->slug === $group['keep']['slug'] && ! $keep->merged_into && ! $keep->is_locked && $keep->status === 'resolved';
            foreach ($group['merge'] as $row) {
                $case = $cases->get($row['id']);
                $reason = match (true) {
                    ! $keepOk => "the kept case {$group['keep']['id']} changed",
                    ! $case || $case->slug !== $row['slug'] || $case->status !== $row['status'] => 'changed since the plan was made',
                    $case->merged_into || $case->is_locked || $case->is_pinned => 'already merged, locked or pinned',
                    // Only the site's own text may leave the lists; a visitor's answer stays visible
                    $comments->get($case->id, collect())->contains(fn ($comment) => ! $comment->user_id || $comment->user_id !== $case->user_id) => 'has a comment from someone else',
                    default => null,
                };
                if ($reason) {
                    $skipped[] = "{$row['id']} {$reason}";

                    continue;
                }
                if ($write) {
                    // Without touching updated_at, so --undo leaves no trace
                    DB::table('issues')->where('id', $case->id)->update(['status' => 'duplicate', 'merged_into' => $keep->id, 'is_locked' => true]);
                }
                $done++;
            }
        }

        return [$done, $skipped];
    }

    private function undo(array $plan): array
    {
        $done = 0;
        $skipped = [];
        foreach ($plan as $group) {
            foreach ($group['merge'] as $row) {
                $changed = DB::table('issues')->where(['id' => $row['id'], 'slug' => $row['slug'], 'merged_into' => $group['keep']['id']])
                    ->update(['status' => $row['status'], 'merged_into' => null, 'is_locked' => false]);
                $changed ? $done++ : $skipped[] = "{$row['id']} is not merged into {$group['keep']['id']}";
            }
        }

        return [$done, $skipped];
    }
}
