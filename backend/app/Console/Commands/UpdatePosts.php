<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Post;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Applies a reviewed plan from database/plans to blog posts: new text, titles and descriptions, and posts taken
 * offline because another one replaces them (resources/post-redirects.json sends their visitors on).
 *
 * The plan holds the earlier value of every field. A post that changed since then is left alone, and --undo
 * needs no other backup.
 */
class UpdatePosts extends Command
{
    private const FIELDS = ['title', 'slug', 'excerpt', 'content', 'meta_description', 'meta_keywords', 'featured_image', 'is_published'];

    protected $signature = 'posts:update {plan : File name in database/plans, without .json} {--apply : Write the changes} {--undo : Reverse them}';

    protected $description = 'Check, apply or undo a reviewed plan for blog posts';

    public function handle(): int
    {
        $name = (string) $this->argument('plan');
        $plan = preg_match('/^[a-z0-9-]+$/', $name) ? json_decode((string) @file_get_contents(database_path("plans/{$name}.json")), true) : null;
        if (! isset($plan['posts']) || ($this->option('apply') && $this->option('undo'))) {
            $this->line('REJECTED: no such plan, or both --apply and --undo');

            return self::FAILURE;
        }
        [$from, $to] = $this->option('undo') ? ['new', 'old'] : ['old', 'new'];
        $write = $this->option('apply') || $this->option('undo');

        if (! $write) {
            $this->checkSources($plan['posts']);
        }

        [$done, $skipped] = DB::transaction(function () use ($plan, $from, $to, $write) {
            $done = 0;
            $skipped = [];
            foreach ($plan['posts'] as $row) {
                $post = Post::find($row['id']);
                $wrong = $post ? array_keys(array_filter($row[$from], fn ($value, $field) => ! in_array($field, self::FIELDS, true) || $post->$field !== $value, ARRAY_FILTER_USE_BOTH)) : ['post'];
                if ($wrong || array_keys($row['old']) !== array_keys($row['new'])) {
                    $skipped[] = "{$row['id']} is not as expected: ".implode(', ', $wrong);

                    continue;
                }
                if ($write) {
                    // The date of the change tells search engines and readers that the text is new
                    $post->update($row[$to]);
                    $post->touch();
                    foreach ([$row['id'], $row['old']['slug'] ?? null, $row['new']['slug'] ?? null, $post->slug] as $key) {
                        Cache::forget("post.v2.{$key}");
                    }
                }
                $done++;
            }

            return [$done, $skipped];
        });

        foreach ($skipped as $reason) {
            $this->line('SKIPPED: '.$reason);
        }
        if ($write) {
            Cache::put('posts.last_updated', now(), now()->addDay());
            Cache::forget('posts.popular');
            Cache::forget('related-links.v1');
            SitemapController::clearCache();
        }
        $word = $this->option('undo') ? 'RESTORED' : ($write ? 'APPLIED' : 'CHECKED');
        $this->line("{$word}: {$done} posts, skipped ".count($skipped));

        return self::SUCCESS;
    }

    /** Names every outside link of the new texts that does not open. Some sites refuse programs, so 403 needs a look by hand. */
    private function checkSources(array $rows): void
    {
        $links = [];
        foreach ($rows as $row) {
            preg_match_all('~href="(https?://[^"]+)"~', $row['new']['content'] ?? '', $found);
            foreach (array_diff($found[1], $this->links($row['old']['content'] ?? '')) as $link) {
                $links[html_entity_decode($link)] = $row['id'];
            }
        }
        foreach (array_chunk($links, 10, true) as $part) {
            $urls = array_keys($part);
            $pages = Http::pool(fn ($pool) => array_map(fn ($url, $i) => $pool->as((string) $i)->timeout(20)->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; link check)'])->get($url), $urls, array_keys($urls)));
            foreach ($urls as $i => $url) {
                $page = $pages[$i] ?? null;
                $status = $page instanceof \Illuminate\Http\Client\Response ? $page->status() : 'no answer';
                if ($status !== 200) {
                    $this->line("LINK {$status}: {$part[$url]} {$url}");
                }
            }
        }
        $this->line('LINK check: '.count($links).' links opened');
    }

    private function links(string $html): array
    {
        preg_match_all('~href="(https?://[^"]+)"~', $html, $found);

        return $found[1];
    }
}
