<?php

namespace App\Support;

use Monolog\LogRecord;
use Monolog\Processor\ProcessorInterface;

/** Keeps passwords, keys and visitors' contact details out of the logs, whatever the code passes to Log. */
class LogMasker implements ProcessorInterface
{
    private const SECRET_FIELDS = '/(password|passwd|secret|token|api_?key|authorization|phone|recovery_code|two_factor_code)/i';

    private const PATTERNS = [
        '/[\w.+-]+(@|%40)[\w-]+(\.[\w-]+)+/u' => '[email]',
        '/\b(AIza[\w-]{20,}|sk-[\w-]{20,}|GOCSPX-[\w-]{10,}|eyJ[\w-]{10,}\.[\w-]+\.[\w-]+)/' => '[key]',
        '/((?:[?&]|\b)(?:token|key|code|password)=)[^\s&"\']+/i' => '$1[hidden]',
    ];

    public function __invoke(LogRecord $record): LogRecord
    {
        return $record->with(message: $this->text($record->message), context: $this->fields($record->context));
    }

    private function text(string $text): string
    {
        return preg_replace(array_keys(self::PATTERNS), array_values(self::PATTERNS), $text) ?? '[unreadable text]';
    }

    private function fields(array $fields): array
    {
        foreach ($fields as $name => $value) {
            if (is_string($name) && (is_string($value) || is_array($value)) && ! in_array($value, ['', [], 'present', 'missing'], true) && preg_match(self::SECRET_FIELDS, $name)) {
                $fields[$name] = '[hidden]';
            } elseif (is_string($value)) {
                $fields[$name] = $this->text($value);
            } elseif (is_array($value)) {
                $fields[$name] = $this->fields($value);
            }
        }

        return $fields;
    }
}
