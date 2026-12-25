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
 * publishes corrected answers (and brings a case back with "restore"), takes back faulty ones and hides the comments that came with the import.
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
        if (! isset($plan['correct']) || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: no such plan, or both --apply and --undo');

            return self::FAILURE;
        }
        $plan += ['take_back' => [], 'comments_before' => null];
        $undo = (bool) $this->option('undo');
        $write = $undo || $this->option('apply');
        if (! $write) {
            $this->checkSources($plan['correct']);
        }

        [$corrected, $takenBack, $comments, $skipped] = DB::transaction(function () use ($plan, $undo, $write) {
            $cases = Issue::whereIn('id', [...array_column($plan['correct'], 'id'), ...array_column($plan['take_back'], 'id')])->get()->keyBy('id');
            $corrected = $takenBack = 0;
            $skipped = [];
            foreach ($plan['correct'] as $row) {
                $new = $this->answer($row);
                [$from, $to] = $undo ? [$new, $row['old']] : [$row['old'], $new];
                $case = $cases->get($row['id']);
                $restore = $row['restore'] ?? false;
                // A case that comes back is under review before, and visible after
                if (! $case || $case->slug !== $row['slug'] || $case->merged_into || $case->resolution_notes !== $from || $case->isUnderReview() !== ($restore && ! $undo)) {
                    $skipped[] = "{$row['id']} answer is not the expected one";

                    continue;
                }
                if ($write) {
                    // The date tells search engines that the page changed
                    DB::table('issues')->where('id', $case->id)->update(['resolution_notes' => $to, 'updated_at' => now()]
                        + ($restore ? ['status' => $undo ? 'closed' : 'resolved', 'is_locked' => $undo] : []));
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
            $query = DB::table('comments')->when(! $plan['comments_before'], fn ($q) => $q->whereRaw('1 = 0'))->where('commentable_type', 'Issue')->whereNotNull('user_id')
                ->where('created_at', '<', $plan['comments_before'] ?? now())->where('is_approved', ! $undo)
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
        // Diagrams added to an answer that was right already: nothing was corrected
        if ($row['same_text'] ?? false) {
            return HtmlCleaner::clean($row['answer']);
        }
        $link = $row['link'] ?? null;

        return HtmlCleaner::clean($row['answer']
            .'<p>'.($link ? 'Read more: <a href="'.e($link).'">'.e(parse_url($link, PHP_URL_HOST)).'</a>. ' : '').'This answer was corrected in December 2026. Test changes on a copy before you use them on a live system.</p>');
    }

    /** A source must open, and must contain the setting or phrase that the answer relies on. */
    private function checkSources(array $rows): void
    {
        $rows = array_values(array_filter($rows, fn ($row) => $row['link'] ?? null));
        $pages = [];
        // Ten at a time, so that a hundred sources stay well inside the time limit of the SSH step
        foreach (array_chunk($rows, 10, true) as $part) {
            $pages += Http::pool(fn ($pool) => array_map(fn ($i) => $pool->as((string) $i)->timeout(20)->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; link check)'])->get($rows[$i]['link']), array_keys($part)));
        }
        foreach ($rows as $i => $row) {
            $link = $row['link'];
            $page = $pages[$i] ?? null;
            $answered = $page instanceof \Illuminate\Http\Client\Response;
            [$status, $body] = $answered ? [$page->status(), $page->body()] : ['no answer', ''];
            if ($status !== 200) {
                $this->line("LINK {$status}: {$row['id']} {$link}");
            } elseif (isset($row['proof'])) {
                $text = (string) preg_replace('/[\s\x{A0}]+/u', ' ', html_entity_decode(strip_tags($body), ENT_QUOTES | ENT_HTML5));
                if (mb_stripos($text, $row['proof']) === false) {
                    // A short text means that the page is filled in by a script
                    $this->line("LINK without \"{$row['proof']}\": {$row['id']} {$link} (".mb_strlen($text).' characters)');
                }
            }
        }
    }
}
