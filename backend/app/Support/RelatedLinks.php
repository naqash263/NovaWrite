<?php

namespace App\Support;

use App\Models\Issue;
use App\Models\Post;
use App\Models\Project;
use App\Models\Workflow;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Cache;

/**
 * Links at the end of articles, workflow templates, projects and community cases: the closest pages by the
 * words of their titles, the newer and older page, and a service, case study and free tools for the topic.
 *
 * The newer and older page matter for search engines: they give every page at least one link.
 * Topics and their services and tools are in resources/related-links.json.
 */
class RelatedLinks
{
    private const HEADINGS = ['blog' => 'Related articles', 'workflows' => 'Similar workflow templates', 'projects' => 'Other projects', 'community' => 'Similar cases'];

    /** Words that say nothing about the topic. */
    private const COMMON = ['to', 'on', 'in', 'of', 'or', 'is', 'it', 'by', 'at', 'as', 'an', 'be', 'no', 'vs', 'we', 'new', 'the', 'and', 'for', 'with', 'your', 'you', 'from', 'that', 'this', 'when', 'after', 'due', 'not', 'how', 'what', 'why', 'are', 'can', 'using', 'into', 'fails', 'fail', 'failing', 'error', 'errors', 'issue', 'guide', 'complete', 'ultimate', 'best', 'step', 'unlocking', 'mastering', 'despite', 'missing', 'every', 'work', '2024', '2025', '2026', '2027'];

    /** Dates in addresses are UTC, as in the sitemap. */
    public static function path(string $type, Post|Workflow|Project|Issue $record): string
    {
        $date = in_array($type, ['blog', 'workflows'], true) ? ($record->published_at ?? $record->created_at) : null;

        return match ($type) {
            'community' => '/community/issues/'.($record->slug ?: $record->id),
            'projects' => '/projects/'.$record->slug,
            default => '/'.$type.($date instanceof CarbonInterface ? '/'.$date->copy()->utc()->format('Y/m/d') : '').'/'.$record->slug,
        };
    }

    /** @return array{same: array, newer: ?array, older: ?array, other: array, service: array, case_study: array, tools: array} */
    public static function for(string $type, Post|Workflow|Project|Issue $record): array
    {
        $index = self::index();
        $path = self::path($type, $record);
        $words = self::words($record->title.' '.self::topic($type, $record));
        $used = array_count_values(array_merge(...array_column($index, 'words')));
        $score = fn (array $page) => array_sum(array_map(fn ($word) => log((count($index) + 1) / $used[$word]), array_intersect($page['words'], $words)));
        $link = fn (?array $page) => $page ? ['to' => $page['to'], 'label' => $page['label']] : null;

        $family = array_values(array_filter($index, fn ($page) => $page['type'] === $type));
        $at = array_search($path, array_column($family, 'to'), true);
        $newer = $at ? $family[$at - 1] : null;
        $older = $at === false ? null : ($family[$at + 1] ?? null);
        $near = array_filter([$path, $newer['to'] ?? null, $older['to'] ?? null]);

        // Stable sort: equal scores stay newest first
        $rank = function (array $pages) use ($score, $near) {
            $pages = array_filter($pages, fn ($page) => ! in_array($page['to'], $near, true));
            $pages = array_map(fn ($page) => $page + ['score' => $score($page)], $pages);
            usort($pages, fn ($a, $b) => $b['score'] <=> $a['score']);

            return $pages;
        };
        $same = array_slice($rank($family), 0, 5);
        // Two shared rare words or more, so that no page is offered for a chance match
        $other = array_filter($rank(array_filter($index, fn ($page) => $page['type'] !== $type)), fn ($page) => $page['score'] >= 0.9 * log(count($index) + 1) && count(array_intersect($page['words'], $words)) > 1);

        $rule = self::rule($record->title, self::topic($type, $record));

        return [
            'heading' => self::HEADINGS[$type],
            'same' => array_map($link, $same),
            'newer' => $link($newer),
            'older' => $link($older),
            'other' => array_map($link, array_slice($other, 0, 3)),
        ] + $rule;
    }

    /** The same links as HTML, for readers without JavaScript. */
    public static function html(array $links): string
    {
        $list = fn (array $items) => $items ? '<ul>'.implode('', array_map(fn ($l) => '<li><a href="'.e($l['to']).'">'.e($l['label']).'</a></li>', $items)).'</ul>' : '';
        $part = fn (string $heading, array $items) => $items ? '<section><h2>'.e($heading).'</h2>'.$list($items).'</section>' : '';
        $service = $links['service'];

        return $part($links['heading'], $links['same'])
            .$part('Also useful', [...$links['other'], $links['case_study']])
            .$part('Free tools for this', $links['tools'])
            .'<section><h2>'.e($service['label']).'</h2><p>'.e($service['text']).' <a href="'.e($service['to']).'">See '.e($service['label']).'</a></p></section>'
            .$part('Newer and older', array_values(array_filter([$links['newer'], $links['older']])));
    }

    /** Every public page of the four kinds, newest first. */
    private static function index(): array
    {
        return Cache::remember('related-links.v1', now()->addMinutes(10), function () {
            $public = fn ($query) => $query->where(fn ($q) => $q->whereNull('access_level')->orWhereIn('access_level', ['public', '']));
            $sets = [
                'blog' => $public(Post::with('category')->live())->orderByDesc('published_at')->orderByDesc('id')->get(['id', 'title', 'slug', 'category_id', 'published_at', 'created_at']),
                'workflows' => $public(Workflow::with('category')->published())->orderByDesc('published_at')->orderByDesc('id')->get(['id', 'title', 'slug', 'workflow_category_id', 'published_at', 'created_at']),
                'projects' => Project::published()->orderByDesc('id')->get(['id', 'title', 'slug', 'created_at']),
                'community' => Issue::with('category')->listed()->orderByDesc('created_at')->orderByDesc('id')->get(['id', 'title', 'slug', 'category_id', 'created_at']),
            ];
            $index = [];
            foreach ($sets as $type => $records) {
                foreach ($records as $record) {
                    $index[] = ['type' => $type, 'to' => self::path($type, $record), 'label' => (string) $record->title, 'words' => self::words($record->title.' '.self::topic($type, $record))];
                }
            }

            return $index;
        });
    }

    private static function topic(string $type, Post|Workflow|Project|Issue $record): string
    {
        return $type === 'projects' ? '' : (string) $record->category?->name;
    }

    private static function words(string $text): array
    {
        preg_match_all('/[\p{L}\p{N}]+(?:\.[\p{L}]+)?/u', mb_strtolower($text), $found);
        $words = array_filter($found[0], fn ($word) => mb_strlen($word) > 1 && ! in_array($word, self::COMMON, true));

        // "dashboards" and "dashboard" are the same topic
        return array_values(array_unique(array_map(fn ($word) => mb_strlen($word) > 4 ? preg_replace('/(?<!s)s$/', '', $word) : $word, $words)));
    }

    /** The topic with the most hits; the title counts double. */
    private static function rule(string $title, string $topic): array
    {
        static $data = null;
        $data ??= json_decode((string) file_get_contents(resource_path('related-links.json')), true, 512, JSON_THROW_ON_ERROR);
        $best = $data['default'];
        $most = 0;
        foreach ($data['rules'] as $rule) {
            $pattern = '~(?<![\p{L}\p{N}])(?:'.$rule['match'].')(?![\p{L}\p{N}])~iu';
            $hits = 2 * preg_match_all($pattern, $title) + preg_match_all($pattern, $topic);
            if ($hits > $most) {
                [$best, $most] = [$rule, $hits];
            }
        }

        return ['service' => $data['services'][$best['service']], 'case_study' => $best['case_study'], 'tools' => $best['tools']];
    }
}
