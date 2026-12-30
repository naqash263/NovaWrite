<?php

/**
 * Writes the AI settings (backend/config/ai.php) into the saved copy of the settings that the live site uses.
 * Laravel reads neither .env nor config/ when that copy exists, so a new setting or key stays unknown to it.
 * Only the "ai" part changes: the copy also holds paths and mail settings that must stay as they are.
 *
 * Usage: php scripts/live-ai-config.php <backend directory>. Prints no values.
 */
$dir = rtrim($argv[1] ?? '', '/');
$file = "$dir/bootstrap/cache/config.php";
if (! is_file($file)) {
    exit("No saved settings: the site reads .env itself\n");
}

require "$dir/vendor/autoload.php";
Dotenv\Dotenv::create(Illuminate\Support\Env::getRepository(), $dir)->safeLoad();

$settings = require $file;
if (! is_array($settings) || ! isset($settings['app']['key'], $settings['database'])) {
    fwrite(STDERR, "The saved settings look wrong, nothing changed\n");
    exit(1);
}
$new = ['ai' => require "$dir/config/ai.php"] + $settings;
if ($new == $settings) {
    exit("The AI settings are up to date\n");
}

// Written next to it, read back, then swapped in one step: the site never sees half a file
$temp = tempnam(dirname($file), 'cfg');
file_put_contents($temp, '<?php return '.var_export($new, true).';'.PHP_EOL);
$check = require $temp;
$rest = fn (array $all) => array_diff_key($all, ['ai' => 1]);
if ($check !== $new || $rest($check) != $rest($settings)) {
    unlink($temp);
    fwrite(STDERR, "The new settings did not read back the same, nothing changed\n");
    exit(1);
}
chmod($temp, fileperms($file) & 0777);
rename($temp, $file);
echo 'AI settings saved for the live site, Claude key: '.($new['ai']['claude']['key'] ? 'yes' : 'no')."\n";
