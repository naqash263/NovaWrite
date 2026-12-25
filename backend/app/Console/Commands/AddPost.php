<?php

namespace App\Console\Commands;

use App\Console\Concerns\OpensLinks;
use App\Events\NewBlogPost;
use App\Http\Controllers\Api\SitemapController;
use App\Models\Category;
use App\Models\Post;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

/**
 * Publishes the weekly article from database/plans/blog-YYYY-MM-DD.json, after the owner has read it.
 * The rules are in docs/weekly-blog.md; what a program can check is checked here.
 */
class AddPost extends Command
{
    use OpensLinks;

    private const DAYS_BETWEEN = 5;

    private const FIELDS = ['title', 'slug', 'excerpt', 'content', 'meta_description', 'meta_keywords'];

    protected $signature = 'posts:add {plan? : File name in database/plans, without .json; the newest article when left out} {--apply : Publish it} {--undo : Take it offline}';

    protected $description = 'Check, publish or take back the weekly blog article';

    public function handle(): int
    {
        $files = glob(database_path('plans/blog-[0-9]*.json')) ?: [];
        $name = (string) ($this->argument('plan') ?: basename((string) end($files), '.json'));
        $new = preg_match('/^blog-\d{4}-\d{2}-\d{2}$/', $name) ? json_decode((string) @file_get_contents(database_path("plans/{$name}.json")), true) : null;
        if (! is_array($new) || array_filter([...self::FIELDS, 'category'], fn ($key) => ! is_string($new[$key] ?? null) || trim($new[$key]) === '') || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: no such article, a field is missing, or both --apply and --undo');

            return self::FAILURE;
        }
        $post = Post::where('slug', $new['slug'])->first();

        if ($this->option('undo')) {
            if (! $post || $post->content !== $new['content']) {
                $this->line('REJECTED: the article is not there, or it was changed since; use the admin');

                return self::FAILURE;
            }
            // Offline, not deleted: comments and views stay
            $post->update(['is_published' => false]);
            $this->refresh($post);
            $this->line("TAKEN BACK: {$post->slug}");

            return self::SUCCESS;
        }

        $problems = $this->problems($new, $post);
        preg_match_all('~href="(https?://[^"]+)"~', $new['content'], $found);
        if ($this->openLinks(array_fill_keys(array_map('html_entity_decode', array_unique($found[1])), $new['slug'])) > 0) {
            $problems[] = 'a source link is dead';
        }
        foreach ($problems as $problem) {
            $this->line("REJECTED: {$problem}");
        }
        if ($problems) {
            return self::FAILURE;
        }
        if (! $this->option('apply')) {
            $this->line("CHECKED: {$new['title']}");

            return self::SUCCESS;
        }

        $values = array_intersect_key($new, array_flip(self::FIELDS)) + ['is_published' => true, 'approval_status' => 'approved', 'published_at' => now(), 'category_id' => $this->category($new['category'])];
        if ($post) {
            $post->update($values);
        } else {
            $post = Post::create($values + ['user_id' => User::where('role', 'admin')->orderBy('id')->firstOrFail()->id]);
        }
        $this->refresh($post);
        event(new NewBlogPost($post));
        $this->line('PUBLISHED: '.config('app.url').'/blog/'.$post->published_at->utc()->format('Y/m/d').'/'.$post->slug);

        return self::SUCCESS;
    }

    /** @return list<string> */
    private function problems(array $new, ?Post $post): array
    {
        $html = $new['content'];
        $text = html_entity_decode(strip_tags(str_replace('<', ' <', (string) preg_replace('~<figure\b.*?</figure>~is', '', $html))), ENT_QUOTES | ENT_HTML5);
        $words = preg_match_all('/[\pL\pN][\pL\pN\'’._-]*/u', $text);
        preg_match_all('~<h2>(.*?)</h2>~', $html, $headings);
        preg_match_all('~href="/blog/\d{4}/\d{2}/\d{2}/([^"#/]+)~', $html, $inside);
        $missing = array_diff(array_unique($inside[1]), Post::live()->whereIn('slug', $inside[1])->pluck('slug')->all());
        $moved = json_decode((string) @file_get_contents(resource_path('post-redirects.json')), true) ?? [];
        $recent = Post::live()->where('published_at', '>', now()->subDays(self::DAYS_BETWEEN))->when($post, fn ($q) => $q->where('id', '!=', $post->id))->value('title');

        return array_keys(array_filter([
            'an article with this address is live already' => $post?->is_published,
            "wait: \"{$recent}\" came out less than ".self::DAYS_BETWEEN.' days ago' => $recent !== null,
            'title: 20 to 60 characters' => mb_strlen($new['title']) < 20 || mb_strlen($new['title']) > 60,
            'title: another article has the same one' => Post::live()->where('title', $new['title'])->when($post, fn ($q) => $q->where('id', '!=', $post->id))->exists(),
            'slug: short lower-case words, no year, never used before' => ! preg_match('/^[a-z0-9]+(-[a-z0-9]+){1,8}$/', $new['slug']) || preg_match('/(^|-)20\d\d(-|$)/', $new['slug']) || isset($moved[$new['slug']]),
            'meta_description: 110 to 160 characters' => mb_strlen($new['meta_description']) < 110 || mb_strlen($new['meta_description']) > 160,
            'excerpt: at most 200 characters' => mb_strlen($new['excerpt']) > 200,
            'category: must exist' => $this->category($new['category']) === null,
            "content: 600 to 1500 words without the diagrams, not {$words}" => $words < 600 || $words > 1500,
            'content: needs the sections "The short answer" and "Start with this today"' => array_diff(['The short answer', 'Start with this today'], $headings[1]) !== [],
            'content: at least four source links' => preg_match_all('~href="https://(?!naqashthaheem\.com)~', $html) < 4,
            'content: a link to one of our services' => ! str_contains($html, 'href="/services/'),
            'content: unknown article '.implode(', ', $missing) => $missing !== [],
            'content: no scripts, handlers, h1 or frames' => (bool) preg_match('~<(script|iframe|h1|style|form|object|embed)\b|\son\w+=|javascript:~i', $html),
            'content: left-over markup such as ** or [1]' => (bool) preg_match('/\*\*|\]\(|\[\d+\]/', (string) preg_replace('~<(pre|code)\b.*?</\1>~s', '', $html)),
            'content: claims about clients or tests that never happened' => (bool) preg_match('/\b(my|our) clients?\b|\bwe helped\b|\bin (my|our) experience\b|\bguaranteed\b|\blorem ipsum\b/i', $text),
        ]));
    }

    private function category(string $name): ?int
    {
        return Category::whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->value('id');
    }

    private function refresh(Post $post): void
    {
        Cache::forget("post.v2.{$post->id}");
        Cache::forget("post.v2.{$post->slug}");
        Cache::put('posts.last_updated', now(), now()->addDay());
        Cache::forget('posts.popular');
        Cache::forget('related-links.v1');
        SitemapController::clearCache();
    }
}
