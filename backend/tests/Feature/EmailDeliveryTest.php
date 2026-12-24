<?php

namespace Tests\Feature;

use App\Models\EmailQueue;
use App\Models\N8nConfiguration;
use App\Models\User;
use App\Services\DirectMailer;
use App\Services\EmailService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Enquiries and account emails leave from this server, and never make the visitor wait or fail. */
class EmailDeliveryTest extends TestCase
{
    private string $outbox;

    protected function setUp(): void
    {
        parent::setUp();
        // Stands in for the server's mail program: saves each message it is given
        $this->outbox = sys_get_temp_dir().'/outbox-'.uniqid();
        mkdir($this->outbox);
        file_put_contents($this->outbox.'/mailer', "#!/bin/sh\ncat > \"{$this->outbox}/\$(date +%s%N).eml\"\n");
        chmod($this->outbox.'/mailer', 0755);
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array', 'auth.defaults.guard' => 'web', 'app.key' => 'base64:'.base64_encode(str_repeat('k', 32)), 'app.url' => 'https://naqashthaheem.com', 'mail.server_command' => $this->outbox.'/mailer -t']);

        $strings = fn (string $table, array $columns, ?callable $more = null) => Schema::create($table, function (Blueprint $t) use ($columns, $more) {
            $t->id();
            foreach ($columns as $column) {
                $t->text($column)->nullable();
            }
            $more && $more($t);
            $t->timestamps();
        });
        $strings('contacts', ['name', 'email', 'phone', 'company', 'subject', 'message', 'inquiry_type', 'source', 'file_id', 'ip_address', 'user_agent']);
        $strings('users', ['name', 'email', 'password', 'role', 'password_reset_token', 'password_reset_expires_at', 'email_verified_at']);
        $strings('email_queue', ['action', 'recipient_email', 'recipient_name', 'details', 'status', 'last_error', 'provider_name', 'completed_at'], function ($t) { $t->integer('attempts')->default(0); $t->integer('max_attempts')->default(1); });
        $strings('email_logs', ['action', 'recipient_email', 'status', 'error_message', 'payload', 'response', 'attempts', 'failure_reason_code', 'failure_category', 'error_details', 'http_status_code', 'provider_name']);
        $strings('email_unsubscribes', ['email', 'email_type', 'token', 'unsubscribed_at']);
        $strings('email_templates', ['name', 'subject', 'body', 'type', 'category'], fn ($t) => $t->boolean('is_active')->default(true));
        $strings('smtp_configurations', ['name', 'host', 'port', 'username', 'password', 'encryption', 'from_address', 'from_name'], fn ($t) => $t->boolean('is_active')->default(false));
        $strings('n8n_configurations', ['name', 'webhook_url'], function ($t) { $t->integer('webhook_timeout')->default(120); $t->integer('max_retry_attempts')->default(1); $t->boolean('is_active')->default(false); $t->boolean('auto_notify_on_failure')->default(false); });
    }

    protected function tearDown(): void
    {
        array_map('unlink', glob($this->outbox.'/*'));
        rmdir($this->outbox);
        parent::tearDown();
    }

    /** @return string[] */
    private function sent(): array
    {
        return array_map(fn ($file) => quoted_printable_decode(file_get_contents($file)), glob($this->outbox.'/*.eml'));
    }

    private function enquire(array $with = [])
    {
        return $this->postJson('/api/contact', $with + ['name' => 'Sara Buyer', 'email' => 'sara@example.com', 'subject' => "Invoices\r\nBcc: x@example.com", 'message' => 'We want to automate <b>invoices</b> this month.', 'inquiry_type' => 'project', 'source' => 'service:ai-automation']);
    }

    public function test_enquiry_reaches_the_owner_with_reply_to_and_the_sender_gets_a_receipt(): void
    {
        $this->enquire()->assertCreated();

        [$owner, $receipt] = $this->sent();
        $this->assertStringContainsString('To: contact@naqashthaheem.com', $owner);
        $this->assertStringContainsString('Reply-To: Sara Buyer <sara@example.com>', $owner);
        $this->assertStringContainsString('automate <b>invoices</b> this month', $owner);
        $this->assertStringContainsString('service:ai-automation', $owner);
        $this->assertDoesNotMatchRegularExpression('/^Bcc:/mi', preg_split('/\R\R/', $owner)[0]);
        $this->assertStringContainsString('To: sara@example.com', $receipt);
        $this->assertStringNotContainsString('invoices', $receipt);
        $this->assertSame('server', EmailQueue::where('action', 'contact_form')->value('provider_name'));
    }

    public function test_enquiry_is_saved_when_no_email_can_leave(): void
    {
        config(['mail.server_command' => '/nonexistent/mailer -t']);
        N8nConfiguration::create(['name' => 'n8n', 'webhook_url' => 'http://127.0.0.1:9/x', 'is_active' => true]);

        $this->enquire()->assertCreated()->assertJson(['success' => true]);

        $this->assertSame(1, DB::table('contacts')->count());
        $this->assertSame('failed', EmailQueue::where('action', 'contact_form')->first()->status);
    }

    public function test_broken_smtp_account_falls_back_to_the_server(): void
    {
        DB::table('smtp_configurations')->insert(['host' => '127.0.0.1', 'port' => '9', 'username' => 'u', 'password' => \Crypt::encryptString('old'), 'from_address' => 'a@example.com', 'is_active' => true]);
        $this->assertSame(['smtp', 'server'], app(DirectMailer::class)->routes());
        $this->assertSame('server', app(DirectMailer::class)->send('b@example.com', 'Hi', 'Text'));
        $this->assertCount(1, $this->sent());
    }

    public function test_password_reset_link_is_emailed_and_values_are_escaped(): void
    {
        DB::table('email_templates')->insert(['name' => 'password_reset', 'subject' => 'Reset for {{user_name}}', 'body' => '<p>Hi {{user_name}}</p><a href="{{reset_url}}">Reset</a>', 'type' => 'html']);
        User::create(['name' => '<i>Omar</i>', 'email' => 'omar@example.com', 'password' => 'secret-password']);

        $this->postJson('/api/auth/forgot-password', ['email' => 'omar@example.com'])->assertOk();

        [$mail] = $this->sent();
        $this->assertStringContainsString('To: omar@example.com', $mail);
        $this->assertStringContainsString('https://naqashthaheem.com/reset-password?token=', $mail);
        $this->assertStringContainsString('<p>Hi &lt;i&gt;Omar&lt;/i&gt;</p>', $mail);
    }

    public function test_unknown_template_reports_failure_without_n8n(): void
    {
        $this->assertFalse(app(EmailService::class)->sendTemplateEmail('missing', [], 'a@example.com'));
        $this->assertSame([], $this->sent());
    }

    public function test_check_command_tests_each_route_and_prints_no_addresses(): void
    {
        $this->artisan('email:check')->expectsOutputToContain('- server: accepted')->doesntExpectOutputToContain('@')->assertSuccessful();
        $this->assertStringContainsString('Subject: Email test: server', $this->sent()[0]);
        $this->assertSame('login failed for [address]', DirectMailer::withoutAddresses("login failed\n for me@example.com"));
    }
}
