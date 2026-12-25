<?php

namespace App\Services;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Issue;
use App\Models\IssueCategory;
use App\Models\User;
use App\Support\HtmlCleaner;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;

/**
 * Publishes the daily researched community case. Nobody reviews it by hand, so everything that can
 * be checked is checked here: every source must open and really contain the quoted words, every
 * source must be cited in the text, and the case must be new, substantial and the only one that day.
 */
class CasePublisher
{
    private const TIMEZONE = 'Asia/Dubai';

    /** Text that claims experience we do not have, or was never finished. */
    private const FORBIDDEN = ['as an ai', 'language model', 'lorem ipsum', 'todo', 'my client', 'our client', 'we helped a client', 'in my experience', 'in our experience', 'guaranteed'];

    /** @return list<string> reasons not to publish; empty when the case is good */
    public function problems(array $case): array
    {
        if (! Schema::hasColumn('issues', 'sources')) {
            return ['The database update for researched cases has not been run yet.'];
        }

        $problems = [];
        $need = function (bool $ok, string $reason) use (&$problems) {
            if (! $ok) {
                $problems[] = $reason;
            }
        };
        $text = fn (string $key) => is_string($case[$key] ?? null) ? trim($case[$key]) : '';
        [$title, $summary, $description, $solution] = array_map($text, ['title', 'summary', 'description', 'solution']);
        $sources = is_array($case['sources'] ?? null) ? array_values($case['sources']) : [];
        $labels = is_array($case['labels'] ?? null) ? $case['labels'] : [];

        $need(mb_strlen($title) >= 30 && mb_strlen($title) <= 110 && $title === strip_tags($title), 'title: 30 to 110 characters of plain text');
        $need($this->words($summary) >= 25 && $this->words($summary) <= 80 && $summary === strip_tags($summary), 'summary: a direct answer of 25 to 80 words, plain text');
        $need($this->words($description) >= 60, 'description: at least 60 words about the problem');
        // A diagram repeats the text, so its words do not count
        $need($this->words($this->withoutDiagrams($solution)) >= 250, 'solution: at least 250 words, without the diagrams');
        $need(preg_match_all('~<h[23]\b~i', $solution) >= 2, 'solution: at least two headings (h2 or h3)');
        $need(count($labels) >= 2 && count($labels) <= 6 && ! array_filter($labels, fn ($l) => ! is_string($l) || ! preg_match('/^[\pL\pN][\pL\pN .+#\/-]{1,39}$/u', $l)), 'labels: 2 to 6 short words');
        $need($this->category($text('category')) !== null, 'category: must be one of '.IssueCategory::where('is_active', true)->orderBy('id')->pluck('name')->implode(', '));

        array_push($problems, ...$this->diagramProblems($description, $solution));

        $all = mb_strtolower($title.' '.$summary.' '.strip_tags($description.' '.$solution));
        foreach (self::FORBIDDEN as $phrase) {
            $need(! preg_match('/\b'.preg_quote($phrase, '/').'\b/u', $all), "text: remove \"{$phrase}\"");
        }

        if ($title !== '' && ($same = $this->similar($title))) {
            $problems[] = "title: too close to an existing case, \"{$same}\"";
        }
        $today = now(self::TIMEZONE)->startOfDay()->utc();
        $need(! Issue::whereNotNull('sources')->where('created_at', '>=', $today)->exists(), 'A researched case was already published today.');

        return [...$problems, ...$this->sourceProblems($sources, $solution)];
    }

    public function publish(array $case): Issue
    {
        $author = User::where('role', 'admin')->orderBy('id')->firstOrFail();
        $issue = Issue::create([
            'title' => trim($case['title']),
            'summary' => trim($case['summary']),
            'description' => HtmlCleaner::clean($case['description']),
            'resolution_notes' => $this->linkCitations(HtmlCleaner::clean($case['solution']), count($case['sources'])),
            'sources' => array_map(fn ($s) => ['title' => trim($s['title']), 'publisher' => trim($s['publisher']), 'url' => $s['url'], 'checked_at' => now()->toDateString()], array_values($case['sources'])),
            'labels' => array_values(array_map('trim', $case['labels'])),
            'category_id' => $this->category($case['category']),
            'priority' => 'medium',
            'status' => 'resolved',
            'user_id' => $author->id,
            'resolved_by' => $author->id,
            'resolved_at' => now(),
        ]);

        Cache::put('issues.last_updated', now(), now()->addDays(30));
        SitemapController::clearCache();

        return $issue;
    }

    /** Diagrams help only when they are few, named and true. The shapes are described in docs/content-rules.md. */
    private function diagramProblems(string $description, string $solution): array
    {
        $problems = [];
        if (stripos($description, '<figure') !== false) {
            $problems[] = 'description: put diagrams into the solution';
        }
        preg_match_all('~<figure\b.*?</figure>~is', $solution, $found);
        if (count($found[0]) > 3) {
            $problems[] = 'solution: at most three diagrams';
        }
        foreach ($found[0] as $i => $figure) {
            $n = $i + 1;
            $clean = HtmlCleaner::clean($figure);
            if (! preg_match('~^<figure class="guide(?: not-prose)?"><figcaption>.{5,120}</figcaption><(ol|ul) class="(flow|ladder|steps|pyramid|bars)" role="list">~s', $clean, $shape)) {
                $problems[] = "diagram {$n}: needs class \"guide\", a figcaption and one list of the class flow, ladder, steps, pyramid or bars";

                continue;
            }
            $items = substr_count($clean, '<li');
            if ($items < 2 || $items > ($shape[2] === 'steps' ? 8 : 5)) {
                $problems[] = "diagram {$n}: 2 to 5 parts, or up to 8 for steps";
            }
            if ($shape[2] === 'bars' && ($items !== substr_count($clean, 'style="--v:') || ! preg_match('/\[\d+\]/', $figure))) {
                $problems[] = "diagram {$n}: every bar needs its length (style=\"--v:40\"), and the numbers need a source such as [2]";
            }
        }

        return $problems;
    }

    private function sourceProblems(array $sources, string $solution): array
    {
        if (count($sources) < 3 || count($sources) > 8) {
            return ['sources: 3 to 8 are needed'];
        }
        $problems = $hosts = [];
        foreach ($sources as $i => $source) {
            $n = $i + 1;
            foreach (['title', 'publisher', 'url', 'quote'] as $key) {
                if (! is_string($source[$key] ?? null) || trim($source[$key]) === '') {
                    return [...$problems, "source {$n}: {$key} is missing"];
                }
            }
            $host = strtolower((string) parse_url($source['url'], PHP_URL_HOST));
            if (! preg_match('~^https://~', $source['url']) || ! HtmlCleaner::safeUrl($source['url']) || ! preg_match('/^(?!.*(?:^|\.)(?:localhost|local|internal)$)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/', $host)) {
                $problems[] = "source {$n}: needs a public https address";
            } elseif (str_ends_with($host, 'naqashthaheem.com')) {
                $problems[] = "source {$n}: this site cannot be its own source";
            }
            $hosts[$host] = true;
            $quoteWords = $this->words($source['quote']);
            if ($quoteWords < 5 || $quoteWords > 40) {
                $problems[] = "source {$n}: quote 5 to 40 words copied from the page";
            }
        }
        if (count($hosts) < 2) {
            $problems[] = 'sources: use at least two different websites';
        }

        preg_match_all('/\[(\d+)\]/', strip_tags($this->withoutCode($this->withoutDiagrams($solution))), $cited);
        $cited = array_unique(array_map('intval', $cited[1]));
        foreach (array_diff(range(1, count($sources)), $cited) as $n) {
            $problems[] = "source {$n}: never cited in the solution as [{$n}]";
        }
        foreach (array_diff($cited, range(1, count($sources))) as $n) {
            $problems[] = "solution: [{$n}] has no source";
        }

        return $problems ?: $this->unverified($sources);
    }

    /** Opens each source and looks for the quoted words, so no source can be invented. */
    private function unverified(array $sources): array
    {
        $answers = Http::pool(fn ($pool) => array_map(fn ($source) => $pool->timeout(20)->connectTimeout(10)
            ->withOptions(['allow_redirects' => ['max' => 5, 'protocols' => ['https']]])
            ->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; SourceCheck/1.0)', 'Accept' => 'text/html,text/plain,*/*;q=0.5'])
            ->get($source['url']), $sources));

        $problems = [];
        foreach ($sources as $i => $source) {
            $n = $i + 1;
            $answer = $answers[$i] ?? null;
            if (! $answer instanceof Response || ! $answer->successful()) {
                $problems[] = "source {$n}: did not open".($answer instanceof Response ? ' ('.$answer->status().')' : '');
            } else {
                $body = mb_scrub($answer->body());
                $page = $this->plain(preg_match('~<html\b|<!doctype html~i', $body) ? $this->visibleText($body) : $body);
                if (! str_contains($page, $this->plain($source['quote']))) {
                    $problems[] = "source {$n}: the quoted words are not on the page (".mb_strlen($page).' letters read)';
                }
            }
        }

        return $problems;
    }

    /** What a reader can see. Walks the page instead of one big pattern, which gives up on large pages. */
    private function visibleText(string $html): string
    {
        foreach (['script', 'style', 'noscript'] as $tag) {
            $kept = '';
            $from = 0;
            while (($start = stripos($html, "<{$tag}", $from)) !== false) {
                $kept .= substr($html, $from, $start - $from).' ';
                $end = stripos($html, "</{$tag}", $start);
                $from = $end === false ? strlen($html) : $end;
            }
            $html = $kept.substr($html, $from);
        }

        return html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }

    /** Comparable text: no spaces, punctuation style or letter case. */
    private function plain(string $text): string
    {
        return preg_replace('/[^\pL\pN]+/u', '', mb_strtolower($text)) ?? '';
    }

    private function words(string $html): int
    {
        return preg_match_all('/[\pL\pN][\pL\pN\'’._-]*/u', html_entity_decode(strip_tags(str_replace('<', ' <', $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    private function category(string $name): ?int
    {
        return $name === '' ? null : IssueCategory::where('is_active', true)->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->value('id');
    }

    /** An existing title that shares most of its meaningful words. */
    private function similar(string $title): ?string
    {
        $words = fn (string $t) => array_unique(array_filter(preg_split('/[^\pL\pN]+/u', mb_strtolower($t)), fn ($w) => mb_strlen($w) > 2 && ! in_array($w, ['the', 'and', 'for', 'with', 'not', 'when', 'after', 'how', 'fix', 'from'], true)));
        $new = $words($title);
        foreach (Issue::listed()->pluck('title') as $existing) {
            $old = $words($existing);
            if ($old && $new && count(array_intersect($new, $old)) / min(count($new), count($old)) >= 0.7) {
                return $existing;
            }
        }

        return null;
    }

    private function withoutDiagrams(string $html): string
    {
        return preg_replace('~<figure\b.*?</figure>~is', '', $html) ?? '';
    }

    private function withoutCode(string $html): string
    {
        return preg_replace('~<(pre|code)\b.*?</\1>~is', '', $html) ?? '';
    }

    /** Turns [2] into a link to source 2, except inside code. */
    private function linkCitations(string $html, int $count): string
    {
        $parts = preg_split('~(<(?:pre|code)\b.*?</(?:pre|code)>)~is', $html, -1, PREG_SPLIT_DELIM_CAPTURE);
        foreach ($parts as $i => $part) {
            if ($i % 2 === 0) {
                $parts[$i] = preg_replace_callback('/\[(\d+)\]/', fn ($m) => (int) $m[1] >= 1 && (int) $m[1] <= $count ? "<a href=\"#source-{$m[1]}\">[{$m[1]}]</a>" : $m[0], $part);
            }
        }

        return implode('', $parts);
    }
}
