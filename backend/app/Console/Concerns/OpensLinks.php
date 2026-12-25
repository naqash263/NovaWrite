<?php

namespace App\Console\Concerns;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/** Opens the source links of a text from the live server, ten at a time, and names every one that does not answer with a page. */
trait OpensLinks
{
    /**
     * @param  array<string, int|string>  $links  address => what it belongs to
     * @return int how many are dead (404 or 410); other answers often mean that the site refuses programs
     */
    private function openLinks(array $links): int
    {
        $dead = 0;
        foreach (array_chunk($links, 10, true) as $part) {
            $urls = array_keys($part);
            $pages = Http::pool(fn ($pool) => array_map(fn ($url, $i) => $pool->as((string) $i)->timeout(20)->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; link check)'])->get($url), $urls, array_keys($urls)));
            foreach ($urls as $i => $url) {
                $page = $pages[$i] ?? null;
                $status = $page instanceof Response ? $page->status() : 'no answer';
                if ($status !== 200) {
                    $dead += in_array($status, [404, 410], true) ? 1 : 0;
                    $this->line("LINK {$status}: {$part[$url]} {$url}");
                }
            }
        }
        $this->line('LINK check: '.count($links).' links opened');

        return $dead;
    }
}
