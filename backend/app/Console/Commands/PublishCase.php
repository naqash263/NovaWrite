<?php

namespace App\Console\Commands;

use App\Services\CasePublisher;
use Illuminate\Console\Command;

/** Reads one case as JSON from standard input. See docs/daily-case.md. */
class PublishCase extends Command
{
    protected $signature = 'cases:publish {--dry-run : Check only, publish nothing} {--file= : Read from a file instead}';

    protected $description = 'Check a researched community case and publish it when every check passes';

    public function handle(CasePublisher $publisher): int
    {
        $case = json_decode((string) file_get_contents($this->option('file') ?: 'php://stdin'), true);
        if (! is_array($case)) {
            $this->line('REJECTED: the case is not valid JSON');

            return self::FAILURE;
        }
        if ($problems = $publisher->problems($case)) {
            foreach ($problems as $problem) {
                $this->line('REJECTED: '.$problem);
            }

            return self::FAILURE;
        }
        if ($this->option('dry-run')) {
            $this->line('CHECKED: the case can be published');

            return self::SUCCESS;
        }
        $this->line('PUBLISHED: '.rtrim(config('app.url'), '/').'/community/issues/'.$publisher->publish($case)->slug);

        return self::SUCCESS;
    }
}
