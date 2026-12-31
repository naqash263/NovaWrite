<?php

/**
 * Helper of change-login-key.sh. Keys come in through the environment and errors show no values.
 *   php login-key.php read <settings file>    prints the login key the live site uses (for the calling script only)
 *   php login-key.php save <settings file>    writes NEW_KEY into the saved settings, everything else stays
 *   php login-key.php token <user id>         prints a login signed with KEY, valid for two minutes
 */
[, $action, $target] = $argv + [null, '', ''];

if ($action === 'token') {
    $encode = fn (string $value) => rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    $now = time();
    $body = $encode(json_encode(['typ' => 'JWT', 'alg' => 'HS256'])).'.'.$encode(json_encode([
        'iss' => 'login-key-check', 'iat' => $now, 'nbf' => $now, 'exp' => $now + 120,
        'sub' => $target, 'jti' => bin2hex(random_bytes(8)), 'prv' => sha1('App\Models\User'),
    ]));
    exit($body.'.'.$encode(hash_hmac('sha256', $body, getenv('KEY'), true)));
}

$settings = is_file($target) ? require $target : null;
if (! is_string($settings['jwt']['secret'] ?? null) || ! isset($settings['app'], $settings['database'])) {
    fwrite(STDERR, "The saved settings look wrong\n");
    exit(1);
}
if ($action === 'read') {
    exit($settings['jwt']['secret']);
}
if ($action !== 'save' || strlen((string) getenv('NEW_KEY')) < 32) {
    fwrite(STDERR, "Nothing to save\n");
    exit(1);
}

$new = $settings;
$new['jwt']['secret'] = getenv('NEW_KEY');
// Written next to it, read back, then swapped in one step: the site never sees half a file
$temp = tempnam(dirname($target), 'cfg');
file_put_contents($temp, '<?php return '.var_export($new, true).';'.PHP_EOL);
if ((require $temp) !== $new) {
    unlink($temp);
    fwrite(STDERR, "The new settings did not read back the same\n");
    exit(1);
}
chmod($temp, fileperms($target) & 0777);
rename($temp, $target);
