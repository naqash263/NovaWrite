<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\SitemapController;
use App\Models\Post;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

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
}
