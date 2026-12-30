<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SiteAssistant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class AssistantController extends Controller
{
    public function __construct(private SiteAssistant $assistant) {}

    /** The page shows the chat only when it can answer. */
    public function status(): JsonResponse
    {
        return response()->json(['available' => $this->assistant->available()]);
    }

    public function ask(Request $request): JsonResponse
    {
        $input = $request->validate([
            'question' => 'required|string|min:2|max:400',
            'state' => 'nullable|string|max:40000',
        ]);

        if (! $this->assistant->available()) {
            return $this->stop(503, 'unavailable');
        }
        $visitor = 'assistant-visitor:'.sha1((string) $request->ip());
        if (RateLimiter::tooManyAttempts($visitor, config('ai.assistant.answers_per_visitor'))) {
            return $this->stop(429, 'visitor_limit');
        }
        if ($this->assistant->left($input['state'] ?? null) === 0) {
            return $this->stop(409, 'chat_full');
        }
        RateLimiter::hit($visitor, 86400);

        try {
            $answer = $this->assistant->answer($input['question'], $input['state'] ?? null);
        } catch (\RuntimeException) {
            return $this->stop(503, 'unavailable');
        }
        unset($answer['usage']);

        return response()->json($answer);
    }

    private function stop(int $status, string $reason): JsonResponse
    {
        return response()->json(['reason' => $reason], $status);
    }
}
