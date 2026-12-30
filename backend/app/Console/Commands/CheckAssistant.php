<?php

namespace App\Console\Commands;

use App\Services\SiteAssistant;
use Illuminate\Console\Command;

/**
 * Asks the website assistant a fixed set of real questions and checks the answers.
 * Runs on GitHub after a change to the assistant (assistant-check.yml), never on the live server.
 */
class CheckAssistant extends Command
{
    protected $signature = 'assistant:check';

    protected $description = 'Ask the website assistant its fixed question set and check the answers';

    private array $usage = ['input' => 0, 'cached' => 0, 'output' => 0];

    private array $times = [];

    public function handle(SiteAssistant $assistant): int
    {
        config(['ai.assistant.answers_per_day' => 1000]);
        $read = fn (string $name) => json_decode(file_get_contents(resource_path("assistant/{$name}.json")), true, 512, JSON_THROW_ON_ERROR);
        $failed = 0;

        foreach ($read('questions') as $case) {
            $answer = $this->put($assistant, $case['q']);
            $problems = array_filter([
                in_array($answer['status'], $case['status'], true) ? null : 'status should be '.implode(' or ', $case['status']),
                isset($case['must']) && ! preg_match("/{$case['must']}/iu", $answer['reply']) ? "misses /{$case['must']}/" : null,
                isset($case['mustNot']) && preg_match("/{$case['mustNot']}/iu", $answer['reply']) ? "contains /{$case['mustNot']}/" : null,
                // Arabic letters take fewer words, so one limit fits both languages
                count(preg_split('/\s+/u', $answer['reply'])) > 80 ? 'longer than 80 words' : null,
            ]);
            $failed += $problems ? 1 : 0;
            $this->line(($problems ? 'FAIL' : 'ok  ')." Q: {$case['q']}");
            $this->line("     [{$answer['status']}] {$answer['reply']}".($answer['page'] ? " -> {$answer['page']['path']}" : ''));
            foreach ($problems as $problem) {
                $this->error("     {$problem}");
            }
        }

        foreach ($read('conversations') as $name => $questions) {
            $state = null;
            $this->line("\nCONVERSATION {$name}");
            foreach ($questions as $question) {
                $answer = $this->put($assistant, $question, $state);
                $state = $answer['state'];
                $this->line(json_encode(['q' => $question, 'status' => $answer['status'], 'reply' => $answer['reply'], 'page' => $answer['page']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
            }
        }

        $n = count($this->times);
        sort($this->times);
        $this->line("\nUSAGE ".json_encode(['answers' => $n, 'model' => config('ai.claude.model')] + $this->usage + ['median_seconds' => $this->times[intdiv($n, 2)], 'slowest_seconds' => end($this->times)]));
        $this->line($failed ? "{$failed} answers need work" : 'All answers passed');

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    private function put(SiteAssistant $assistant, string $question, ?string $state = null): array
    {
        $start = microtime(true);
        $answer = $assistant->answer($question, $state);
        $this->times[] = round(microtime(true) - $start, 1);
        foreach ($answer['usage'] as $key => $tokens) {
            $this->usage[$key] += $tokens;
        }

        return $answer;
    }
}
