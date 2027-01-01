<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use App\Support\LogMasker;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Not in config/logging.php: the live site uses a saved copy of the settings
        $logger = Log::channel()->getLogger();
        if ($logger instanceof \Monolog\Logger) {
            $logger->pushProcessor(new LogMasker());
        }

        // Laravel deletes an outdated entry only when the same entry is asked for again. Most never are, and
        // the table grew to 447 MB, so now and then a request clears them after its answer.
        if (! $this->app->runningInConsole() && random_int(1, 200) === 1) {
            $this->app->terminating(fn () => rescue(function () {
                $this->clearOutdatedCache();
                $this->clearOldEmailRecords();
            }));
        }

        $wait = fn (string $text) => fn () => response()->json(['message' => $text], 429);

        // Password guessing: few tries for one account, and a limit for many accounts from one address
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by('login:'.Str::lower($request->string('email')).'|'.$request->ip())->response($wait('Too many login tries. Please wait a minute and try again.')),
            // Someone who changes address with every try. High enough that the owner is not locked out by typing errors
            Limit::perHour(40)->by('login-account:'.Str::lower($request->string('email')))->response($wait('Too many login tries for this account. Please try again in an hour, or log in with Google.')),
            Limit::perHour(60)->by('login:'.$request->ip())->response($wait('Too many login tries. Please try again in an hour.')),
        ]);
        // Each of these sends an email to the address in the form
        RateLimiter::for('account-mail', fn (Request $request) => [
            Limit::perMinute(4)->by('mail:'.$request->ip())->response($wait('Too many requests. Please wait a minute and try again.')),
            Limit::perHour(20)->by('mail-hour:'.$request->ip())->response($wait('Too many requests. Please try again in an hour.')),
            Limit::perHour(5)->by('mail-to:'.Str::lower($request->string('email')))->response($wait('We already sent several emails to this address. Please check your inbox and spam folder, or try again in an hour.')),
        ]);

        // Configure Google OAuth
        Socialite::extend('google', function ($app) {
            $config = $app['config']['services.google'];
            return Socialite::buildProvider(\Laravel\Socialite\Two\GoogleProvider::class, $config);
        });
    }

    public function clearOutdatedCache(): int
    {
        $store = config('cache.stores.'.config('cache.default'));

        return ($store['driver'] ?? '') === 'database'
            ? DB::connection($store['connection'] ?? null)->table($store['table'])->where('expiration', '<=', time())->delete()
            : 0;
    }

    /**
     * Records of sent notices hold addresses and links, and nobody needs them after three months.
     * Messages from the contact form stay: the oldest ones are saved nowhere else.
     */
    public function clearOldEmailRecords(): int
    {
        return array_sum(array_map(fn (string $table) => DB::table($table)
            ->where('action', 'not like', 'contact_form%')->where('created_at', '<', now()->subDays(90))->delete(), ['email_logs', 'email_queue']));
    }
}
