<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class LoginProtectionTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'jwt.secret' => str_repeat('t', 64), 'cache.default' => 'array']);
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('role')->default('user');
            $table->timestamp('email_verified_at')->nullable();
            $table->boolean('two_factor_enabled')->default(false);
            $table->string('two_factor_secret')->nullable();
            $table->json('two_factor_recovery_codes')->nullable();
            $table->timestamps();
        });
        \Illuminate\Support\Facades\Event::fake();
    }

    private function user(array $more = []): User
    {
        return User::create($more + ['name' => 'Sara', 'email' => 'sara@example.com', 'password' => 'right-password', 'email_verified_at' => now()]);
    }

    private function login(array $more = [])
    {
        return $this->postJson('/api/auth/login', $more + ['email' => 'sara@example.com', 'password' => 'right-password']);
    }

    public function test_guessing_a_password_is_stopped_and_other_accounts_still_work(): void
    {
        $this->user();
        $this->login()->assertOk()->assertJsonStructure(['token']);
        for ($i = 0; $i < 4; $i++) {
            $this->login(['password' => "guess-{$i}"])->assertStatus(401);
        }
        $this->login()->assertStatus(429)->assertJsonPath('message', 'Too many login tries. Please wait a minute and try again.');
        $this->login(['email' => 'SARA@example.com'])->assertStatus(429);
        $this->login(['email' => 'other@example.com'])->assertStatus(401);
    }

    public function test_changing_the_address_does_not_give_endless_tries(): void
    {
        $this->user();
        for ($i = 1; $i <= 40; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])->login(['password' => "guess-{$i}"])->assertStatus(401);
        }
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])->login()->assertStatus(429);
    }

    public function test_two_step_login_needs_the_password_and_the_code(): void
    {
        $secret = (new Google2FA())->generateSecretKey();
        $user = $this->user(['two_factor_enabled' => true, 'two_factor_secret' => $secret, 'two_factor_recovery_codes' => ['RECOVER-ONE', 'RECOVER-TWO']]);

        $this->login()->assertStatus(403)->assertJsonPath('two_factor_required', true)->assertJsonMissingPath('token');
        $this->login(['code' => 'RECOVER-NO'])->assertStatus(403)->assertJsonMissingPath('token');
        $this->login(['code' => (new Google2FA())->getCurrentOtp($secret)])->assertOk()->assertJsonStructure(['token']);
        $this->login(['code' => 'RECOVER-ONE'])->assertOk();
        $this->assertSame(['RECOVER-TWO'], $user->fresh()->two_factor_recovery_codes);

        // These gave a login for the email address and the code alone
        $this->postJson('/api/auth/2fa/verify-login', ['email' => 'sara@example.com', 'code' => '123456'])->assertNotFound();
        $this->postJson('/api/auth/2fa/recovery', ['email' => 'sara@example.com', 'recovery_code' => 'RECOVER-TWO'])->assertNotFound();
    }

    public function test_routes_that_send_mail_or_use_paid_ai_have_a_limit(): void
    {
        $open = ['api/auth/register', 'api/auth/forgot-password', 'api/auth/resend-verification', 'api/auth/reset-password', 'api/cv-ai/extract', 'api/cv-ai/tailor', 'api/issues', 'api/assistant', 'api/contact'];
        $found = [];
        foreach (Route::getRoutes() as $route) {
            if (in_array('POST', $route->methods()) && in_array($route->uri(), $open)) {
                $found[] = $route->uri();
                $this->assertNotEmpty(preg_grep('/^throttle:/', $route->gatherMiddleware()), $route->uri().' has no limit');
            }
        }
        $this->assertEqualsCanonicalizing($open, $found);
    }

    public function test_a_password_set_before_the_address_was_verified_is_dropped_by_google_login(): void
    {
        $user = $this->user(['email_verified_at' => null]);
        $drop = new \ReflectionMethod(\App\Http\Controllers\Api\GoogleAuthController::class, 'dropUnverifiedPassword');
        $drop->invoke(app(\App\Http\Controllers\Api\GoogleAuthController::class), $user);
        $this->assertFalse(Hash::check('right-password', $user->password));

        $user = new User(['password' => 'right-password', 'email_verified_at' => now()]);
        $drop->invoke(app(\App\Http\Controllers\Api\GoogleAuthController::class), $user);
        $this->assertTrue(Hash::check('right-password', $user->password));
    }
}
