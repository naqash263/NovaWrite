<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Issue;
use App\Support\HtmlCleaner;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Applies a reviewed plan from database/plans to the imported community cases:
 * publishes corrected answers, takes back faulty ones and hides the comments that came with the import.
 *
 * Nothing is deleted. The plan holds the earlier answer and status, so --undo needs no other backup.
 */
class ReviewCases extends Command
{
    protected $signature = 'cases:review {plan : File name in database/plans, without .json} {--apply : Write the changes} {--undo : Reverse them}';

    protected $description = 'Check, apply or undo a reviewed plan for the answers of community cases';

    public function handle(): int
    {
        $name = (string) $this->argument('plan');
        $plan = preg_match('/^[a-z0-9-]+$/', $name) ? json_decode((string) @file_get_contents(database_path("plans/{$name}.json")), true) : null;
        if (! isset($plan['correct'], $plan['take_back'], $plan['comments_before']) || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: no such plan, or both --apply and --undo');

            return self::FAILURE;
        }
        $undo = (bool) $this->option('undo');
        $write = $undo || $this->option('apply');
        if (! $write) {
            $this->checkLinks($plan['correct']);
        }

        [$corrected, $takenBack, $comments, $skipped] = DB::transaction(function () use ($plan, $undo, $write) {
            $cases = Issue::whereIn('id', [...array_column($plan['correct'], 'id'), ...array_column($plan['take_back'], 'id')])->get()->keyBy('id');
            $corrected = $takenBack = 0;
            $skipped = [];
            foreach ($plan['correct'] as $row) {
                $new = $this->answer($row);
                [$from, $to] = $undo ? [$new, $row['old']] : [$row['old'], $new];
                $case = $cases->get($row['id']);
                if (! $case || $case->slug !== $row['slug'] || $case->merged_into || $case->resolution_notes !== $from) {
                    $skipped[] = "{$row['id']} answer is not the expected one";

                    continue;
                }
                if ($write) {
                    // The date tells search engines that the page changed
                    DB::table('issues')->where('id', $case->id)->update(['resolution_notes' => $to, 'updated_at' => now()]);
                }
                $corrected++;
            }
            foreach ($plan['take_back'] as $row) {
                $case = $cases->get($row['id']);
                $ready = $case && $case->slug === $row['slug'] && ! $case->merged_into
                    && ($undo ? $case->isUnderReview() : $case->status === $row['status'] && ! $case->is_locked && ! $case->is_pinned && ! $case->sources);
                if (! $ready) {
                    $skipped[] = "{$row['id']} changed since the plan was made";

                    continue;
                }
                if ($write) {
                    DB::table('issues')->where('id', $case->id)->update($undo ? ['status' => $row['status'], 'is_locked' => false] : ['status' => 'closed', 'is_locked' => true]);
                }
                $takenBack++;
            }

            // Comments the import wrote under the name of the case's own author, never those of visitors
            $query = DB::table('comments')->where('commentable_type', 'Issue')->whereNotNull('user_id')
                ->where('created_at', '<', $plan['comments_before'])->where('is_approved', ! $undo)
                ->whereExists(fn ($q) => $q->from('issues')->whereColumn('issues.id', 'comments.commentable_id')->whereColumn('issues.user_id', 'comments.user_id'));
            $comments = $write ? $query->update(['is_approved' => $undo]) : $query->count();

            return [$corrected, $takenBack, $comments, $skipped];
        });

        foreach ($skipped as $reason) {
            $this->line('SKIPPED: '.$reason);
        }
        if ($write) {
            Cache::put('issues.last_updated', now(), now()->addDays(30));
            SitemapController::clearCache();
        }
        $word = $undo ? 'RESTORED' : ($write ? 'APPLIED' : 'CHECKED');
        $this->line("{$word}: {$corrected} corrected answers, {$takenBack} answers taken back, {$comments} comments, skipped ".count($skipped));

        return self::SUCCESS;
    }

    private function answer(array $row): string
    {
        $link = $row['link'] ?? null;

        return HtmlCleaner::clean($row['answer']
            .'<p>'.($link ? 'Read more: <a href="'.e($link).'">'.e(parse_url($link, PHP_URL_HOST)).'</a>. ' : '').'This answer was corrected in December 2026. Test changes on a copy before you use them on a live system.</p>');
    }

    /** Readers should not be sent to pages that no longer exist. */
    private function checkLinks(array $rows): void
    {
        foreach (array_unique(array_filter(array_column($rows, 'link'))) as $link) {
            try {
                $status = Http::timeout(15)->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; link check)'])->get($link)->status();
            } catch (\Throwable) {
                $status = 'no answer';
            }
            if ($status !== 200) {
                $this->line("LINK {$status}: {$link}");
            }
        }
    }
}
