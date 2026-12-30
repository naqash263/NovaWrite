<?php

namespace Tests\Feature;

use App\Services\CareerAiService;
use App\Services\ClaudeService;
use Tests\TestCase;

class KeywordExtractorTest extends TestCase
{
    private function keywords(mixed $answer, int $max = 10): array
    {
        $this->mock(ClaudeService::class, fn ($mock) => $mock->shouldReceive('readyForTools')->andReturn(true));
        $this->mock(CareerAiService::class, fn ($mock) => $mock->shouldReceive('callGeminiApi')->andReturn($answer));

        return $this->withoutMiddleware()
            ->postJson('/api/ai-tools/keyword-extractor/extract', ['text' => 'The plant cleans 38,000 cubic metres a day.', 'maxKeywords' => $max])
            ->assertOk()->json('data.keywords');
    }

    public function test_numbers_with_a_comma_stay_whole(): void
    {
        $this->assertSame(['water plant', '38,000 cubic metres'], $this->keywords(['keywords' => ['Water plant', '38,000 cubic metres', 'water plant']]));
    }

    public function test_a_plain_text_answer_is_split_but_not_inside_a_number(): void
    {
        $this->assertSame(['water plant', '38,000 cubic metres', 'مياه', 'fees'], $this->keywords("Water plant, 38,000 cubic metres، مياه,fees"));
    }

    public function test_never_more_than_the_maximum(): void
    {
        $this->assertCount(5, $this->keywords(['keywords' => ['aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg']], 5));
    }
}
