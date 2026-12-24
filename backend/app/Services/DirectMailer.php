<?php

namespace App\Services;

use App\Models\SmtpConfiguration;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Throwable;

/**
 * Sends email from this server, without n8n: through the SMTP account set in the admin area when
 * there is one, otherwise through the hosting server's own mail program, which needs no password.
 */
class DirectMailer
{
    public const OWNER = 'contact@naqashthaheem.com';

    /** @return string the route that accepted the message */
    public function send(string $to, string $subject, string $body, bool $html = false, ?string $replyTo = null, ?string $replyToName = null): string
    {
        $errors = [];
        foreach ($this->routes() as $route) {
            try {
                $this->sendVia($route, $to, $subject, $body, $html, $replyTo, $replyToName);

                return $route;
            } catch (Throwable $e) {
                $errors[] = $route.': '.self::withoutAddresses($e->getMessage());
            }
        }
        Log::warning('Direct email failed', ['errors' => $errors]);

        throw new RuntimeException(implode(' | ', $errors));
    }

    /** @return string[] */
    public function routes(): array
    {
        return $this->smtp() ? ['smtp', 'server'] : ['server'];
    }

    public function sendVia(string $route, string $to, string $subject, string $body, bool $html = false, ?string $replyTo = null, ?string $replyToName = null): void
    {
        $smtp = $route === 'smtp' ? $this->smtp() : null;
        $from = $smtp?->from_address ?: self::OWNER;
        $mailer = Mail::build($smtp ? [
            'transport' => 'smtp',
            'scheme' => $smtp->encryption === 'ssl' || (int) $smtp->port === 465 ? 'smtps' : 'smtp',
            'host' => $smtp->host,
            'port' => (int) $smtp->port,
            'username' => $smtp->username,
            'password' => $smtp->password,
            'timeout' => 8,
        ] : [
            'transport' => 'sendmail',
            'path' => config('mail.server_command') ?: (ini_get('sendmail_path') ?: '/usr/sbin/sendmail -t -i'),
        ]);

        $build = function (Message $message) use ($to, $subject, $from, $smtp, $replyTo, $replyToName) {
            $message->from($from, $smtp?->from_name ?: 'Naqash Thaheem')->to($to)->subject(trim(preg_replace('/\s+/', ' ', $subject)));
            if ($replyTo) {
                $message->replyTo($replyTo, $replyToName);
            }
        };
        $html ? $mailer->html($body, $build) : $mailer->raw($body, $build);
    }

    private function smtp(): ?SmtpConfiguration
    {
        try {
            $config = SmtpConfiguration::getActive();

            return $config && $config->host && $config->password ? $config : null;
        } catch (Throwable) {
            return null; // no table, or a password this APP_KEY cannot read
        }
    }

    /** Error text that is safe to show in a public deploy log. */
    public static function withoutAddresses(string $text): string
    {
        $text = preg_replace('/[^\s<>"\']+@[^\s<>"\']+/', '[address]', $text);

        return mb_substr(trim(preg_replace('/\s+/', ' ', $text)), 0, 300);
    }
}
