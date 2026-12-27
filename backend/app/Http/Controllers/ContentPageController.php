<?php

namespace App\Http\Controllers;

use App\Models\Issue;
use App\Models\Post;
use App\Models\Project;
use App\Models\Workflow;
use App\Support\HtmlCleaner;
use App\Support\RelatedLinks;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Throwable;

/**
 * HTML for blog posts, workflow templates, projects and community cases, for crawlers that do not run JavaScript.
 *
 * These pages live in the database, so the build-time prerenderer (frontend/scripts/prerender.mjs)
 * cannot write them. The prerendered /blog page is used as the template: it has the app's scripts,
 * header and footer, and hides its static content once JavaScript runs. React then renders the page
 * as before. The lists themselves get their links and page numbers here too, so a crawler can follow them to
 * every page. Titles, descriptions and URLs must match BlogPost, WorkflowDetail, ProjectDetail and IssueDetail.
 */
class ContentPageController extends Controller
{
    /** Entries on one page of a list, as the app asks for them; the others show everything at once. */
    private const PER_PAGE = ['blog' => 9, 'community' => 15];

    public function show(Request $request, string $type, string $path = ''): Response|RedirectResponse
    {
        if ($path === '' || ($type === 'community' && $path === 'issues')) {
            return $this->list($request, $type);
        }
        $shell = @file_get_contents($this->frontendPath().'/index.html');
        abort_if($shell === false, 503);

        try {
            $path = $type === 'community' ? preg_replace('~^issues/~', '', $path) : $path;
            $slug = preg_match('~^(?:\d{4}/\d{2}/\d{2}/)?([^/]+)$~', $path, $match) ? $match[1] : null;
            $record = $slug === null ? null : $this->find($type, $slug);

            // A post that was joined with another one gives its place to it
            if (! $record && $type === 'blog' && $slug !== null && ($moved = Post::replacementFor($slug))) {
                return redirect()->away($this->url(RelatedLinks::path('blog', $this->find('blog', $moved))), 301)->header('Cache-Control', 'no-cache');
            }
            if (! $record) {
                return $this->html($this->replaceMeta($shell, 'name', 'robots', 'noindex, follow'), 404);
            }
            // A merged case gives its place in search results to the case that replaced it
            if ($record instanceof Issue && ($target = $record->mergedTarget())) {
                return redirect()->away($this->url('/community/issues/'.($target->slug ?: $target->id)), 301)->header('Cache-Control', 'no-cache');
            }
            // Restricted content stays behind the app
            if (! in_array($record->access_level ?? 'public', ['public', ''], true)) {
                return $this->html($shell);
            }

            $template = @file_get_contents($this->frontendPath().'/prerender/blog.html');

            $html = $template === false ? $shell : $this->fill($template, $this->page($type, $record), rescue(fn () => RelatedLinks::html(RelatedLinks::for($type, $record)), ''));
            if ($record instanceof Issue && $record->isUnderReview()) {
                $html = $this->replaceMeta($html, 'name', 'robots', 'noindex, follow');
            }

            return $this->html($html);
        } catch (Throwable $e) {
            // The app can still load the page itself
            report($e);

            return $this->html($shell);
        }
    }

    /** Links for the end of a page, for the app. */
    public function related(string $type, string $slug): JsonResponse
    {
        $record = $this->find($type, $slug);
        abort_if(! $record || ! in_array($record->access_level ?? 'public', ['public', ''], true) || ($record instanceof Issue && $record->merged_into), 404);

        return response()->json(RelatedLinks::for($type, $record));
    }

    private function list(Request $request, string $type): Response
    {
        $route = $type === 'community' ? 'community/issues' : $type;
        $html = @file_get_contents($this->frontendPath()."/prerender/{$route}.html") ?: @file_get_contents($this->frontendPath().'/index.html');
        abort_if($html === false, 503);

        try {
            $query = match ($type) {
                'blog' => Post::live()->orderByDesc('published_at')->orderByDesc('id'),
                'workflows' => Workflow::published()->orderByDesc('published_at')->orderByDesc('id'),
                'projects' => Project::published()->orderByDesc('id'),
                'community' => Issue::listed()->orderByDesc('created_at')->orderByDesc('id'),
            };
            $size = self::PER_PAGE[$type] ?? 1000;
            $last = max(1, (int) ceil((clone $query)->count() / $size));
            $page = max(1, (int) $request->query('page', '1'));
            if ($page > $last) {
                return $this->html($this->replaceMeta($html, 'name', 'robots', 'noindex, follow'), 404);
            }
            $columns = ['id', 'title', 'slug', 'created_at', ...($type === 'community' ? [] : ['published_at'])];
            $items = $query->forPage($page, $size)->get($type === 'projects' ? ['id', 'title', 'slug', 'created_at'] : $columns);
            $links = $items->map(fn ($item) => '<li><a href="'.e(RelatedLinks::path($type, $item)).'">'.e($item->title).'</a></li>')->implode('');
            $pages = $last > 1 ? '<nav aria-label="Pages"><ul>'.implode('', array_map(fn ($n) => '<li><a href="/'.$route.($n > 1 ? '?page='.$n : '').'"'.($n === $page ? ' aria-current="page"' : '').'>Page '.$n.'</a></li>', range(1, $last))).'</ul></nav>' : '';
            $html = $this->replace('~</main>(?!.*</main>)~s', '<section><h2>'.($page > 1 ? 'Page '.$page : 'Latest').'</h2><ul>'.$links.'</ul>'.$pages.'</section></main>', $html);
            if ($page > 1) {
                // Each page of a list is a page of its own for search engines
                $url = $this->url("/{$route}?page={$page}");
                $html = $this->replace('~(<link rel="canonical" href=")[^"]*~', '${1}'.e($url), $html);
                $html = $this->replaceMeta($html, 'property', 'og:url', $url);
                $html = preg_replace('~</title>~', " - Page {$page}</title>", $html, 1) ?? $html;
            }
        } catch (Throwable $e) {
            // The app loads the list itself
            report($e);
        }

        return $this->html($html);
    }

    /** Folder with the built frontend; in production the API lives in its api/ subfolder. */
    private function frontendPath(): string
    {
        return config('app.frontend_path') ?? dirname(base_path());
    }

    private function find(string $type, string $slug): Post|Workflow|Project|Issue|null
    {
        return match ($type) {
            // Same rules as the public API, which also accepts a post id
            'blog' => Post::with(['category', 'user'])->live()
                ->where(preg_match('/^\d{1,9}$/', $slug) ? 'id' : 'slug', $slug)->first(),
            'workflows' => Workflow::with('category')->published()->where('slug', $slug)->first(),
            'projects' => Project::published()->where('slug', $slug)->first(),
            // By number or address, as the API does
            'community' => (ctype_digit($slug) && strlen($slug) < 10 ? Issue::with(['category', 'user'])->find((int) $slug) : null)
                ?? Issue::with(['category', 'user'])->where('slug', $slug)->first(),
        };
    }

    private function page(string $type, Post|Workflow|Project|Issue $record): array
    {
        $published = $record->published_at ?? $record->created_at;
        $common = [
            'heading' => $record->title,
            'published' => $published,
            'modified' => $record->updated_at,
            'author' => 'Naqash Thaheem',
        ];

        if ($type === 'blog') {
            return [
                ...$common,
                'title' => $record->title.' | Naqash Thaheem',
                'description' => $this->description($record->meta_description, $record->excerpt, $record->content),
                'path' => RelatedLinks::path('blog', $record),
                'image' => $record->featured_image ?: $record->thumbnail,
                'author' => $record->user?->name ?: 'Naqash Thaheem',
                'schema' => 'BlogPosting',
                'parent' => ['Blog', '/blog'],
                'category' => $record->category?->name,
                'body' => $this->paragraph($record->excerpt).HtmlCleaner::clean($record->content),
            ];
        }

        if ($type === 'community') {
            return [...$common, ...$this->communityCase($record)];
        }

        $isWorkflow = $type === 'workflows';
        $body = $this->paragraph($record->summary);
        if ($isWorkflow) {
            $body .= $this->paragraph(implode(' · ', array_filter([
                $record->estimated_time ? 'Time: '.$record->estimated_time : null,
                $record->difficulty ? 'Difficulty: '.$record->difficulty : null,
            ])));
        }
        $body .= $this->section('Product Description', HtmlCleaner::clean($record->product_description))
            .$this->section('Overview', HtmlCleaner::clean($record->description));
        $body .= $isWorkflow
            ? $this->section('Tools & Technologies', $this->items($record->tools))
                .$this->section('Key Benefits', $this->items($record->benefits))
                .$this->section('How to Use This Workflow', HtmlCleaner::clean($record->instructions))
            : $this->section('Technologies Used', $this->items($record->technologies))
                .$this->section('Key Features', $this->items($record->features))
                .$this->section('Links', $this->link($record->project_url).$this->link($record->github_url));

        return [
            ...$common,
            'title' => $this->seoTitle($record->seo_title) ?: $record->title.($isWorkflow ? ' | AI Automation Workflow by Naqash Thaheem' : ' | Project by Naqash Thaheem'),
            'description' => $this->description($record->meta_description, $record->summary, $record->product_description, $record->description),
            'path' => RelatedLinks::path($type, $record),
            'image' => $record->image_url ?: ($isWorkflow ? '/images/AI%20Automation.png' : null),
            'schema' => $isWorkflow ? 'TechArticle' : 'CreativeWork',
            'parent' => $isWorkflow ? ['Workflow Templates', '/workflows'] : ['Projects', '/projects'],
            'category' => $isWorkflow ? $record->category?->name : null,
            'body' => $body,
        ];
    }

    private function communityCase(Issue $issue): array
    {
        $sources = $issue->sources ?? [];
        $solved = $issue->status === 'resolved' ? (string) $issue->resolution_notes : '';
        $list = implode('', array_map(fn ($s, $i) => '<li id="source-'.($i + 1).'"><a href="'.e($s['url']).'">'.e($s['title']).'</a>, '.e($s['publisher']).'</li>', $sources, array_keys($sources)));

        return [
            'title' => $issue->title.' - Community Issue | Naqash Thaheem',
            'description' => $this->description($issue->summary, $issue->description),
            'path' => RelatedLinks::path('community', $issue),
            'image' => $issue->thumbnail,
            'author' => $issue->user?->name ?: ($issue->guest_name ?: 'Anonymous'),
            // A researched article cites its sources; the others are questions people posted
            'schema' => $sources ? 'TechArticle' : 'DiscussionForumPosting',
            'citation' => array_map(fn ($s) => ['@type' => 'CreativeWork', 'name' => $s['title'], 'url' => $s['url'], 'publisher' => ['@type' => 'Organization', 'name' => $s['publisher']]], $sources),
            'parent' => ['Community', '/community/issues'],
            'category' => $issue->category?->name,
            'body' => $this->section('Quick answer', $this->paragraph($issue->summary))
                .$this->section($sources ? 'The problem' : 'Issue Description', HtmlCleaner::article($issue->description))
                .$this->section('Solution', HtmlCleaner::article($solved))
                .($issue->isUnderReview() ? '<p>'.e(Issue::REVIEW_NOTE).'</p>' : '')
                .$this->section('Sources', $list === '' ? '' : '<ol>'.$list.'</ol><p>'.e(Issue::RESEARCH_NOTE).'</p>'),
        ];
    }

    private function fill(string $html, array $page, string $related): string
    {
        $url = $this->url($page['path']);
        $image = $page['image'] ? $this->url($page['image']) : null;
        [$parentName, $parentPath] = $page['parent'];

        $work = array_filter([
            '@context' => 'https://schema.org',
            '@type' => $page['schema'],
            $page['schema'] === 'CreativeWork' ? 'name' : 'headline' => $page['heading'],
            'description' => $page['description'],
            'url' => $url,
            'mainEntityOfPage' => $url,
            'image' => $image,
            'datePublished' => $page['published']?->toIso8601ZuluString(),
            'dateModified' => $page['modified']?->toIso8601ZuluString(),
            'articleSection' => $page['category'],
            'text' => $page['schema'] === 'DiscussionForumPosting' ? HtmlCleaner::summary($page['body'], 5000) : null,
            'citation' => $page['citation'] ?? null,
            'author' => array_filter(['@type' => 'Person', 'name' => $page['author'], 'url' => $page['author'] === 'Naqash Thaheem' || $page['parent'][1] !== '/community/issues' ? $this->url('/about') : null]),
        ]);
        $crumbs = ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $this->url('/')],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $parentName, 'item' => $this->url($parentPath)],
            ['@type' => 'ListItem', 'position' => 3, 'name' => $page['heading'], 'item' => $url],
        ]];

        $html = $this->replace('~<title>.*?</title>~s', '<title>'.e($page['title']).'</title>', $html);
        $html = $this->replace('~<script type="application/ld\+json">.*?</script>\s*~s', '', $html);
        $html = $this->replace('~(<link rel="canonical" href=")[^"]*~', '${1}'.e($url), $html);
        foreach (['title', 'description'] as $name) {
            $html = $this->replaceMeta($html, 'property', 'og:'.$name, $page[$name]);
            $html = $this->replaceMeta($html, 'name', 'twitter:'.$name, $page[$name]);
        }
        $html = $this->replaceMeta($html, 'name', 'description', $page['description']);
        $html = $this->replaceMeta($html, 'name', 'author', $page['author']);
        $html = $this->replaceMeta($html, 'property', 'og:url', $url);
        $html = $this->replaceMeta($html, 'property', 'og:type', 'article');
        if ($image) {
            $html = $this->replaceMeta($html, 'property', 'og:image', $image);
            $html = $this->replaceMeta($html, 'name', 'twitter:image', $image);
            // Size and alt text describe the default image only
            $html = $this->replace('~\s*<meta property="og:image:(?:width|height|alt)"[^>]*>~', '', $html);
        }

        $head = '';
        foreach ([$work, $crumbs] as $block) {
            $head .= '<script type="application/ld+json">'.json_encode($block, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE).'</script>';
        }
        $html = $this->replace('~</head>~', $head.'</head>', $html);

        $date = $page['published'] ? ' · <time datetime="'.$page['published']->toDateString().'">'.$page['published']->format('F j, Y').'</time>' : '';
        $main = '<main><nav aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="'.$parentPath.'">'.e($parentName).'</a></li><li>'.e($page['heading']).'</li></ol></nav>'
            .'<article><h1>'.e($page['heading']).'</h1><p>By '.e($page['author']).$date.'</p>'.$page['body'].'</article>'.$related.'</main>';

        return $this->replace('~<main>.*?</main>~s', $main, $html);
    }

    /** Literal replacement: article text may contain "$1" or "\1". */
    private function replace(string $pattern, string $with, string $html): string
    {
        $result = preg_replace_callback($pattern, fn ($m) => str_starts_with($with, '${1}') ? $m[1].substr($with, 4) : $with, $html);

        return $result ?? throw new \RuntimeException('Page template: '.preg_last_error_msg());
    }

    private function replaceMeta(string $html, string $attribute, string $name, string $content): string
    {
        return $this->replace('~(<meta '.$attribute.'="'.preg_quote($name, '~').'" content=")[^"]*~', '${1}'.e($content), $html);
    }

    private function description(?string ...$candidates): string
    {
        foreach ($candidates as $candidate) {
            if (($text = HtmlCleaner::summary($candidate)) !== '') {
                return $text;
            }
        }

        return '';
    }

    /** Stored SEO titles are cut at a fixed length and can end in a separator. */
    private function seoTitle(?string $title): string
    {
        return rtrim(trim((string) $title), " ,|-");
    }

    private function url(string $path): string
    {
        return preg_match('~^https?://~', $path) ? $path : rtrim(config('app.url'), '/').'/'.ltrim($path, '/');
    }

    private function paragraph(?string $text): string
    {
        $text = HtmlCleaner::summary($text, PHP_INT_MAX);

        return $text === '' ? '' : '<p>'.e($text).'</p>';
    }

    private function section(string $heading, string $body): string
    {
        return $body === '' ? '' : '<section><h2>'.e($heading).'</h2>'.$body.'</section>';
    }

    private function items(mixed $items): string
    {
        $items = array_filter(array_map(fn ($item) => is_string($item) ? trim($item, " \t\n\"") : '', is_array($items) ? $items : []));

        return $items ? '<ul>'.implode('', array_map(fn ($item) => '<li>'.e($item).'</li>', $items)).'</ul>' : '';
    }

    private function link(?string $url): string
    {
        return $url && HtmlCleaner::safeUrl($url) ? '<p><a href="'.e($url).'">'.e($url).'</a></p>' : '';
    }

    private function html(string $html, int $status = 200): Response
    {
        // Always revalidate: the page names the current build's script files
        return response($html, $status)->header('Content-Type', 'text/html; charset=utf-8')->header('Cache-Control', 'no-cache');
    }
}
