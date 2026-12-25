<?php

namespace App\Console\Commands;

use App\Console\Concerns\OpensLinks;
use Illuminate\Console\Command;

/** Opens the source links of a draft before it is merged. Reads one https address per line; changes nothing. */
class CheckLinks extends Command
{
    use OpensLinks;

    protected $signature = 'links:check {--file= : Text file with one address per line}';

    protected $description = 'Open the source links of a draft from this server';

    public function handle(): int
    {
        $lines = array_filter(array_map('trim', file((string) $this->option('file')) ?: []));
        $links = array_filter($lines, fn ($url) => preg_match('~^https://(?!localhost|[\d.\[]+[/:])[a-z0-9.-]+\.[a-z]{2,}(/|$)~i', $url));
        if (! $links || count($lines) > 80 || count($links) !== count($lines)) {
            $this->line('REJECTED: 1 to 80 public https addresses, one per line');

            return self::FAILURE;
        }

        return $this->openLinks(array_fill_keys($links, 'draft')) ? self::FAILURE : self::SUCCESS;
    }
}
