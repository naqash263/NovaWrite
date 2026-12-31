<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Issue;
use App\Models\Post;
use App\Models\Project;
use App\Models\Workflow;
use App\Support\HtmlCleaner;
use App\Support\RelatedLinks;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Search over articles, workflow templates, projects and community cases. Tools and services are searched in the browser. */
class SearchController extends Controller
{
    /** Type => columns after the title: first the short text, then the long ones */
    private const TYPES = [
        'blog' => ['excerpt', 'content'],
        'workflows' => ['summary', 'description', 'instructions'],
        'projects' => ['summary', 'description'],
        'community' => ['summary', 'description', 'resolution_notes'],
    ];

    public function index(Request $request): JsonResponse
    {
        $input = $request->validate(['q' => 'required|string|max:100', 'limit' => 'nullable|integer|min:1|max:30', 'suggest' => 'nullable|boolean']);
        $words = array_slice(array_values(array_unique(preg_split('/[\s,.;:!?"()]+/u', mb_strtolower($input['q']), -1, PREG_SPLIT_NO_EMPTY))), 0, 6);
        $suggest = (bool) ($input['suggest'] ?? false);
        $limit = (int) ($input['limit'] ?? ($suggest ? 3 : 20));

        $results = [];
        if ($words) {
            foreach (self::TYPES as $type => $columns) {
                // While typing, only titles and short texts: fast, and the reader sees why it matches
                array_push($results, ...$this->find($type, $suggest ? array_slice($columns, 0, 1) : $columns, $words, $limit));
            }
        }

        return response()->json(['data' => $results])->header('Cache-Control', 'public, max-age=300');
    }

    private function find(string $type, array $columns, array $words, int $limit): array
    {
        $query = match ($type) {
            'blog' => Post::live(),
            'workflows' => Workflow::published(),
            'projects' => Project::published(),
            'community' => Issue::listed(),
        };
        if ($type === 'blog' || $type === 'workflows') {
            $query->where(fn (Builder $q) => $q->whereNull('access_level')->orWhereIn('access_level', ['public', '']));
        }

        $inTitle = [];
        $bindings = [];
        foreach ($words as $word) {
            $query->where(function (Builder $q) use ($word, $columns) {
                foreach (['title', ...$columns] as $i => $column) {
                    // Short words such as "ai" or "cv" are inside many others, so they count only at the start of
                    // a word, and only in the title and the short text
                    if (mb_strlen($word) > 3 || $i < 2) {
                        $q->orWhereRaw($this->condition($column), [$this->pattern($word)]);
                    }
                }
            });
            $inTitle[] = 'case when '.$this->condition('title').' then 1 else 0 end';
            $bindings[] = $this->pattern($word);
        }

        $items = $query->orderByRaw('('.implode(' + ', $inTitle).') desc', $bindings)
            ->orderByDesc($type === 'community' || $type === 'projects' ? 'created_at' : 'published_at')->orderByDesc('id')
            ->limit($limit)
            ->get(array_unique(['id', 'title', 'slug', 'created_at', self::TYPES[$type][0], self::TYPES[$type][1], ...($type === 'community' ? ['status'] : ($type === 'projects' ? [] : ['published_at']))]));

        return $items->map(fn ($item) => [
            'type' => $type,
            'title' => $item->title,
            'description' => HtmlCleaner::summary($item->{self::TYPES[$type][0]} ?: $item->{self::TYPES[$type][1]}, 180),
            'url' => RelatedLinks::path($type, $item),
            'date' => ($item->published_at ?? $item->created_at)?->toDateString(),
            'solved' => $type === 'community' ? $item->status === 'resolved' : null,
        ])->all();
    }

    private function condition(string $column): string
    {
        return "(' ' || lower(coalesce({$column}, ''))) like ? escape '!'";
    }

    private function pattern(string $word): string
    {
        $safe = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $word);

        return mb_strlen($word) > 3 ? "%{$safe}%" : "% {$safe}%";
    }
}
