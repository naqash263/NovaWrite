<?php

/**
 * Explain why Laravel cannot start on this server's command line.
 * Usage: php scripts/check-artisan.php   (exit code 0 when Laravel starts)
 *
 * Deploy logs are public, so this prints setting names but never their values.
 */
ini_set('display_errors', '0');
ini_set('log_errors', '0');
$backend = dirname(__DIR__) . '/backend';
$finished = false;

function report(string $step, string $message, string $file = '', int $line = 0): void
{
    // Error messages can quote values from .env, so drop anything quoted or bracketed
    $message = preg_replace(['/\[[^\]]*\]/', '/"[^"]*"/'], ['[hidden]', '"hidden"'], $message);
    echo "❌ $step: " . substr(strtok($message, "\n") ?: 'no message', 0, 300) . "\n";
    if ($file !== '') {
        echo '   at ' . str_replace(dirname(__DIR__), '', $file) . ":$line\n";
    }
}

register_shutdown_function(function () use (&$finished) {
    $error = error_get_last();
    if (!$finished) {
        report('PHP stopped', $error['message'] ?? 'exited without an error', $error['file'] ?? '', $error['line'] ?? 0);
        exit(1);
    }
});

echo '   PHP ' . PHP_VERSION . ', memory limit ' . ini_get('memory_limit') . "\n";

$missing = [];
foreach (json_decode((string) file_get_contents("$backend/composer.lock"), true)['packages'] ?? [] as $package) {
    foreach ($package['require'] ?? [] as $name => $version) {
        if (str_starts_with($name, 'ext-') && !extension_loaded(substr($name, 4))) {
            $missing[substr($name, 4)] = true;
        }
    }
}
foreach (['pdo_pgsql'] as $name) {
    if (!extension_loaded($name)) {
        $missing[$name] = true;
    }
}
echo '   Missing PHP extensions: ' . (implode(', ', array_keys($missing)) ?: 'none') . "\n";
echo '   Cached config: ' . (is_file("$backend/bootstrap/cache/config.php") ? 'yes' : 'no') . "\n";
echo '   Cached config used by the site: ' . (is_file(dirname(__DIR__) . '/public_html/api/bootstrap/cache/config.php') ? 'yes' : 'no') . "\n";

try {
    $step = 'Loading packages';
    require "$backend/vendor/autoload.php";

    $step = 'Reading .env';
    foreach (file("$backend/.env", FILE_IGNORE_NEW_LINES) ?: [] as $number => $line) {
        try {
            Dotenv\Dotenv::parse($line);
        } catch (Throwable $e) {
            $name = preg_match('/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/', $line, $match) ? $match[1] : 'unnamed setting';
            echo "   .env line " . ($number + 1) . " may be invalid: $name\n";
        }
    }
    Dotenv\Dotenv::parse((string) file_get_contents("$backend/.env"));

    $step = 'Starting Laravel';
    $app = require "$backend/bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
} catch (Throwable $e) {
    $finished = true;
    report($step . ' failed (' . get_class($e) . ')', $e->getMessage(), $e->getFile(), $e->getLine());
    exit(1);
}

$finished = true;
echo "✅ Laravel starts\n";
