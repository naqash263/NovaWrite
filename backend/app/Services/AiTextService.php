<?php

namespace App\Services;

use App\Models\GeminiApiKey;
use App\Models\UserApiKey;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;

/**
 * Text for the free AI tools: Gemini first, Claude when Gemini has no key left or fails.
 */
class AiTextService
{
    public function __construct(private ClaudeService $claude, private Client $http) {}

    /** False only when neither provider can be asked. */
    public static function ready(mixed $geminiKey): bool
    {
        return $geminiKey || app(ClaudeService::class)->readyForTools();
    }

    public function generate(mixed $geminiKey, string $prompt, int $timeout = 30): string
    {
        if (! $geminiKey) {
            return $this->claude->text($prompt);
        }
        try {
            return $this->gemini($geminiKey, $prompt, $timeout);
        } catch (\Throwable $e) {
            // A visitor's own key that fails is theirs to correct, so they get the real reason
            if ($geminiKey instanceof UserApiKey || ! $this->claude->readyForTools()) {
                throw $e;
            }
            Log::warning('Gemini failed, asking Claude', ['class' => $e::class, 'code' => $e->getCode()]);

            return $this->claude->text($prompt);
        }
    }

    private function gemini(mixed $key, string $prompt, int $timeout): string
    {
        // The tools that read the answer as data ask for "JSON"; then Gemini must send nothing else
        $json = (bool) preg_match('/(?:return only valid JSON|response in JSON format)/i', $prompt);
        $response = $this->http->post(self::geminiUrl(), [
            // In a header, not in the address: addresses end up in logs and error messages
            'headers' => ['Content-Type' => 'application/json', 'x-goog-api-key' => $this->geminiKeyValue($key)],
            'json' => [
                'contents' => [['parts' => [['text' => $prompt]]]],
                'generationConfig' => ['maxOutputTokens' => 16384] + ($json ? ['responseMimeType' => 'application/json'] : []),
            ],
            'timeout' => $timeout,
        ]);
        $data = json_decode($response->getBody()->getContents(), true);

        $answer = $data['candidates'][0] ?? [];
        // One answer can come in several parts; reading only the first cuts it off
        $text = implode('', array_column(array_filter($answer['content']['parts'] ?? [], fn ($part) => empty($part['thought'])), 'text'));
        if (trim($text) === '' || ($answer['finishReason'] ?? 'STOP') === 'MAX_TOKENS') {
            throw new \RuntimeException('The AI did not finish its answer. Please try again, or use a shorter text.');
        }

        return $text;
    }

    public static function geminiUrl(): string
    {
        return 'https://generativelanguage.googleapis.com/v1beta/models/'.config('ai.gemini.model').':generateContent';
    }

    private function geminiKeyValue(mixed $key): string
    {
        if ($key instanceof GeminiApiKey) {
            $value = decrypt($key->getRawOriginal('api_key'));
            // Older rows were encrypted twice
            try {
                $value = decrypt($value);
            } catch (\Exception) {
            }

            return $value;
        }

        return $key->api_key ?? $key->apiKey ?? throw new \RuntimeException('Invalid API key');
    }
}
