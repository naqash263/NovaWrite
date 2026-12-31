<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Log;
use Monolog\Handler\TestHandler;
use Tests\TestCase;

class LogMaskerTest extends TestCase
{
    public function test_contact_details_and_secrets_stay_out_of_the_log(): void
    {
        $handler = new TestHandler();
        Log::channel()->getLogger()->pushHandler($handler);

        Log::warning('Mail to sara.ahmed+cv@example.co.uk failed, link /reset?token=abc123&email=sara%40example.com', [
            'user_id' => 7,
            'user_email' => 'sara@example.com',
            'request' => ['api_key' => 'AIzaSyA1234567890123456789012345', 'phone' => '+971501234567', 'title' => 'Webhook fails', 'client_secret' => 'x'],
            'text' => 'key AIzaSyA1234567890123456789012345 used',
            'code' => 'missing',
        ]);

        $record = $handler->getRecords()[0];
        $all = $record->message.json_encode($record->context);
        foreach (['sara', 'abc123', 'AIza', '501234567', '"x"'] as $secret) {
            $this->assertStringNotContainsString($secret, $all);
        }
        $this->assertSame(7, $record->context['user_id']);
        $this->assertSame('Webhook fails', $record->context['request']['title']);
        $this->assertSame('missing', $record->context['code']);
    }
}
