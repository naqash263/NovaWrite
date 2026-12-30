<?php

namespace App\Services;

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIStatusException;
use GuzzleHttp\Client as GuzzleClient;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Calls Claude. Prompts and answers are never logged: they can hold what a visitor typed.
 */
class ClaudeService
{
    private const TOOL_LIMIT = 'claude-tools-day';

    public function ready(): bool
    {
        return filled(config('ai.claude.key'));
    }

    /** Second option for the free AI tools: ready, and today's shared limit is not used up. */
    public function readyForTools(): bool
    {
        return $this->ready() && ! RateLimiter::tooManyAttempts(self::TOOL_LIMIT, config('ai.claude.tool_calls_per_day'));
    }

    /** One prompt in, plain text out. */
    public function text(string $prompt): string
    {
        RateLimiter::hit(self::TOOL_LIMIT, 86400);

        return $this->send([['role' => 'user', 'content' => $prompt]])['text'];
    }

    /**
     * A conversation whose answer must match a JSON schema.
     *
     * @param  list<array{role: string, content: string}>  $messages
     * @return array{data: array, usage: array{input: int, cached: int, output: int}}
     */
    public function json(string $system, array $messages, array $schema, string $effort = 'low'): array
    {
        $result = $this->send($messages, $system, $schema, $effort);
        $data = json_decode($result['text'], true);
        if (! is_array($data)) {
            throw new \RuntimeException('Claude did not return JSON');
        }

        return ['data' => $data, 'usage' => $result['usage']];
    }

    private function send(array $messages, ?string $system = null, ?array $schema = null, string $effort = 'low'): array
    {
        $options = [
            'model' => config('ai.claude.model'),
            // Leaves room for the model's thinking, which counts as output
            'maxTokens' => 4096,
            'messages' => $messages,
            'outputConfig' => ['effort' => $effort] + ($schema ? ['format' => ['type' => 'json_schema', 'schema' => $schema]] : []),
        ];
        if ($system) {
            $options['system'] = [['type' => 'text', 'text' => $system, 'cacheControl' => ['type' => 'ephemeral']]];
        }

        try {
            $message = $this->client()->messages->create(...$options);
        } catch (APIStatusException $e) {
            Log::error('Claude request failed', ['status' => $e->status, 'type' => $e->getType()]);
            throw new \RuntimeException('AI service temporarily unavailable. Please try again in a few minutes.', 0, $e);
        } catch (\Throwable $e) {
            Log::error('Claude request failed', ['class' => $e::class]);
            throw new \RuntimeException('AI service temporarily unavailable. Please try again in a few minutes.', 0, $e);
        }

        if ($message->stopReason !== 'end_turn') {
            throw new \RuntimeException("Claude stopped early: {$message->stopReason}");
        }
        $text = '';
        foreach ($message->content as $block) {
            if ($block->type === 'text') {
                $text .= $block->text;
            }
        }
        if (trim($text) === '') {
            throw new \RuntimeException('Claude returned no text');
        }

        return ['text' => $text, 'usage' => [
            'input' => $message->usage->inputTokens + ($message->usage->cacheCreationInputTokens ?? 0),
            'cached' => $message->usage->cacheReadInputTokens ?? 0,
            'output' => $message->usage->outputTokens,
        ]];
    }

    /** Tests bind their own client. */
    private function client(): Client
    {
        return app()->bound(Client::class) ? app(Client::class) : new Client(
            apiKey: config('ai.claude.key'),
            requestOptions: ['transporter' => new GuzzleClient(['timeout' => 25.0]), 'maxRetries' => 1],
        );
    }
}
