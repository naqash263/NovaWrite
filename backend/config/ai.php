<?php

// One place for the AI models, so a model that a provider retires is changed here only.
// (gemini-2.0-flash was switched off on 1 June 2026 and took every AI tool down with it.)
return [
    'gemini' => [
        'model' => env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
    ],

    'claude' => [
        'key' => env('ANTHROPIC_API_KEY'),
        'model' => env('CLAUDE_MODEL', 'claude-haiku-5-5'),
        // Free tools use Claude only when Gemini fails: at most this many times a day, all visitors together
        'tool_calls_per_day' => (int) env('CLAUDE_TOOL_CALLS_PER_DAY', 200),
    ],

    // The assistant on /services/ai-agents-chatbots
    'assistant' => [
        'answers_per_day' => (int) env('ASSISTANT_ANSWERS_PER_DAY', 200),
        'answers_per_visitor' => (int) env('ASSISTANT_ANSWERS_PER_VISITOR', 20),
        'questions_per_chat' => 8,
        'chat_minutes' => 30,
    ],
];
