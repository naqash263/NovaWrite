<?php

namespace App\Console\Commands;

use App\Models\N8nConfiguration;
use App\Services\DirectMailer;
use GuzzleHttp\Client;
use Illuminate\Console\Command;
use Throwable;

/** Sends one test per route to the owner's inbox. Prints no addresses or credentials: its output is public. */
class CheckEmail extends Command
{
    protected $signature = 'email:check';

    protected $description = 'Send a test email to the site owner through every configured route';

    public function handle(DirectMailer $mailer): int
    {
        $ok = false;
        foreach (['smtp' => 'the SMTP account from the admin area', 'server' => "the hosting server's own mail"] as $route => $label) {
            if (! in_array($route, $mailer->routes(), true)) {
                $this->line("- {$route}: not set up");

                continue;
            }
            $started = microtime(true);
            try {
                $mailer->sendVia($route, DirectMailer::OWNER, "Email test: {$route}", "This test was sent through {$label}. If you can read it, this route works.\n\n".now()->toDayDateTimeString().' UTC');
                $ok = true;
                $result = 'accepted, look for "Email test: '.$route.'" in the inbox and spam folder';
            } catch (Throwable $e) {
                $result = 'FAILED: '.DirectMailer::withoutAddresses($e->getMessage());
            }
            $this->line(sprintf('- %s: %s (%.1fs)', $route, $result, microtime(true) - $started));
        }

        $n8n = N8nConfiguration::getActive();
        if (! $n8n) {
            $this->line('- n8n: not set up');
        } else {
            $started = microtime(true);
            try {
                $status = (new Client)->head($n8n->webhook_url, ['timeout' => 10, 'connect_timeout' => 5, 'http_errors' => false])->getStatusCode();
                $result = "server answers with HTTP {$status}";
            } catch (Throwable $e) {
                $result = 'NOT ANSWERING ('.class_basename($e).')';
            }
            $this->line(sprintf('- n8n: %s (%.1fs)', $result, microtime(true) - $started));
        }

        return $ok ? self::SUCCESS : self::FAILURE;
    }
}
