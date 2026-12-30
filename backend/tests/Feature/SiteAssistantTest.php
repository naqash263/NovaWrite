<?php

namespace Tests\Feature;

use Anthropic\Client as Claude;
use App\Services\AiTextService;
use App\Services\CareerAiService;
use App\Services\ClaudeService;
use App\Services\SiteAssistant;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\ClientException;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

class SiteAssistantTest extends TestCase
{
    private array $sent = [];

    protected function setUp(): void
    {
        parent::setUp();
        config(['cache.default' => 'array', 'ai.claude.key' => 'test-key']);
    }

    private function http(array $responses): Client
    {
        $stack = HandlerStack::create(new MockHandler($responses));
        $stack->push(Middleware::history($this->sent));

        return new Client(['handler' => $stack]);
    }

    private function claude(Response ...$responses): void
    {
        $this->app->instance(Claude::class, new Claude(apiKey: 'test-key', requestOptions: ['transporter' => $this->http($responses), 'maxRetries' => 0]));
    }

    private function says(array|string $answer, string $stop = 'end_turn'): Response
    {
        return new Response(200, ['Content-Type' => 'application/json'], json_encode([
            'id' => 'msg_1', 'type' => 'message', 'role' => 'assistant', 'model' => 'claude-haiku-5-5', 'stop_reason' => $stop, 'stop_sequence' => null,
            'content' => [['type' => 'thinking', 'thinking' => '', 'signature' => 'x'], ['type' => 'text', 'text' => is_array($answer) ? json_encode($answer) : $answer]],
            'usage' => ['input_tokens' => 10, 'output_tokens' => 5, 'cache_creation_input_tokens' => 0, 'cache_read_input_tokens' => 0],
        ]));
    }

    private function body(int $i = 0): array
    {
        return json_decode((string) $this->sent[$i]['request']->getBody(), true);
    }

    public function test_it_answers_and_remembers_the_conversation(): void
    {
        $this->claude(
            $this->says(['status' => 'answered', 'reply' => 'Yes, in Arabic and English.', 'page' => '/services/ai-agents-chatbots']),
            $this->says(['status' => 'unknown', 'reply' => 'I do not know.', 'page' => 'none']),
        );
        $first = $this->postJson('/api/assistant', ['question' => 'Arabic too?'])->assertOk()
            ->assertJson(['status' => 'answered', 'left' => 7, 'page' => ['path' => '/services/ai-agents-chatbots', 'label' => 'AI Agents & Chatbots']])
            ->assertJsonMissingPath('usage');
        $this->postJson('/api/assistant', ['question' => 'And Urdu?', 'state' => $first['state']])->assertOk()->assertJson(['left' => 6, 'page' => null]);

        $this->assertSame('claude-haiku-5-5', $this->body()['model']);
        $this->assertSame('json_schema', $this->body()['output_config']['format']['type']);
        $this->assertSame(['type' => 'ephemeral'], $this->body()['system'][0]['cache_control']);
        $this->assertStringContainsString('Will my data be used to train AI models?', $this->body()['system'][0]['text']);
        $this->assertSame(['Arabic too?', 'And Urdu?'], array_values(array_column(array_filter($this->body(1)['messages'], fn ($m) => $m['role'] === 'user'), 'content')));
    }

    public function test_invented_amounts_and_foreign_links_never_reach_the_visitor(): void
    {
        foreach (['It costs AED 5,000.', 'About $300 a month.', 'Only 500 dirhams!', 'السعر ٥٠٠ درهم', 'See https://example.com/offer', 'See naqash https://naqashthaheem.com.evil.example/x'] as $reply) {
            $this->claude($this->says(['status' => 'answered', 'reply' => $reply, 'page' => 'none']));
            $answer = app(SiteAssistant::class)->answer(preg_match('/\p{Arabic}/u', $reply) ? 'بكم؟' : 'How much?');
            $this->assertSame('handover', $answer['status'], $reply);
            $this->assertStringNotContainsString($reply, $answer['reply']);
        }
    }

    public function test_the_reply_is_in_the_language_of_the_question(): void
    {
        foreach (['Can it answer in Arabic?' => 'نعم.', 'هل يرد بالعربية؟' => 'Yes, it does.'] as $question => $reply) {
            $this->claude($this->says(['status' => 'answered', 'reply' => $reply, 'page' => 'none']));
            $this->assertSame(SiteAssistant::handover($question), app(SiteAssistant::class)->answer($question)['reply']);
        }
        $this->assertStringContainsString('not in Arabic', $this->body(0)['messages'][1]['content']);
        $this->assertStringContainsString('reply in Arabic', $this->body(1)['messages'][1]['content']);
    }

    public function test_a_changed_or_old_note_starts_a_new_conversation(): void
    {
        $old = Crypt::encryptString(json_encode(['at' => now()->subHour()->timestamp, 'messages' => [['role' => 'user', 'content' => 'old'], ['role' => 'assistant', 'content' => 'old']]]));
        foreach (['forged', $old] as $i => $state) {
            $this->claude($this->says(['status' => 'answered', 'reply' => 'Hello.', 'page' => 'none']));
            app(SiteAssistant::class)->answer('New question', $state);
            $this->assertCount(1, array_filter($this->body($i)['messages'], fn ($m) => $m['role'] === 'user'));
        }
    }

    public function test_limits(): void
    {
        $this->postJson('/api/assistant', ['question' => ''])->assertStatus(422);
        $this->postJson('/api/assistant', ['question' => str_repeat('a', 401)])->assertStatus(422);

        $full = Crypt::encryptString(json_encode(['at' => now()->timestamp, 'messages' => array_fill(0, 16, ['role' => 'user', 'content' => 'x'])]));
        $this->postJson('/api/assistant', ['question' => 'One more', 'state' => $full])->assertStatus(409);

        config(['ai.assistant.answers_per_visitor' => 1]);
        $this->claude($this->says(['status' => 'answered', 'reply' => 'Hi.', 'page' => 'none']));
        $this->postJson('/api/assistant', ['question' => 'Hello'])->assertOk();
        $this->postJson('/api/assistant', ['question' => 'Hello'])->assertStatus(429)->assertJson(['reason' => 'visitor_limit']);

        config(['ai.assistant.answers_per_day' => 1]);
        $this->getJson('/api/assistant')->assertJson(['available' => false]);
        $this->postJson('/api/assistant', ['question' => 'Hello'])->assertStatus(503);
        $this->assertCount(1, $this->sent);
    }

    public function test_it_is_hidden_without_a_key_and_quiet_when_claude_fails(): void
    {
        $this->claude(new Response(529, [], '{"type":"error","error":{"type":"overloaded_error","message":"busy"}}'), $this->says('{"status":"answ', 'max_tokens'));
        $this->getJson('/api/assistant')->assertJson(['available' => true]);
        $this->postJson('/api/assistant', ['question' => 'Hello'])->assertStatus(503)->assertExactJson(['reason' => 'unavailable']);
        $this->postJson('/api/assistant', ['question' => 'Hello'])->assertStatus(503);

        config(['ai.claude.key' => null]);
        $this->getJson('/api/assistant')->assertJson(['available' => false]);
    }

    public function test_the_free_tools_ask_gemini_first_and_claude_second(): void
    {
        $key = (object) ['api_key' => 'gemini-test'];
        $gemini = new Response(200, [], json_encode(['candidates' => [['content' => ['parts' => [['text' => 'from Gemini']]]]]]));
        $tools = fn (Response ...$r) => new AiTextService(app(ClaudeService::class), $this->http($r));

        $this->assertSame('from Gemini', $tools($gemini)->generate($key, 'Hi'));
        $this->assertStringNotContainsString('gemini-test', (string) $this->sent[0]['request']->getUri());
        $this->assertStringNotContainsString('gemini-2.0', (string) $this->sent[0]['request']->getUri());

        $this->claude($this->says('from Claude'), $this->says('from Claude'));
        $this->assertSame('from Claude', $tools(new Response(404))->generate($key, 'Hi'));
        $this->assertTrue(AiTextService::ready(null));
        $this->assertSame('from Claude', $tools()->generate(null, 'Hi'));

        config(['ai.claude.tool_calls_per_day' => 2]);
        $this->assertFalse(AiTextService::ready(null));
        $this->expectException(ClientException::class);
        $tools(new Response(404))->generate($key, 'Hi');
    }

    private function gemini(array $parts, string $finish = 'STOP'): Response
    {
        return new Response(200, [], json_encode(['candidates' => [['finishReason' => $finish, 'content' => ['parts' => $parts]]]]));
    }

    public function test_a_gemini_answer_in_several_parts_is_read_completely(): void
    {
        config(['ai.claude.key' => null]);
        $ask = fn (Response $r, string $prompt = 'Hi') => (new AiTextService(app(ClaudeService::class), $this->http([$r])))->generate((object) ['api_key' => 'k'], $prompt);

        $this->assertSame('One answer.', $ask($this->gemini([['text' => 'hidden', 'thought' => true], ['text' => 'One '], ['text' => 'answer.']])));
        $this->assertArrayNotHasKey('responseMimeType', $this->body(0)['generationConfig']);
        $ask($this->gemini([['text' => '{}']]), 'Return only valid JSON, no additional text.');
        $this->assertSame('application/json', $this->body(1)['generationConfig']['responseMimeType']);

        $this->expectExceptionMessage('did not finish');
        $ask($this->gemini([['text' => 'Half an ans']], 'MAX_TOKENS'));
    }

    public function test_the_tools_answer_with_claude_and_never_crash_on_an_unreadable_answer(): void
    {
        // No database in this test, so no Gemini key is found and Claude answers
        $this->claude($this->says('Chatbot, تجربة, Chatbot'), $this->says('no data at all'));
        $this->postJson('/api/ai-tools/keyword-extractor/extract', ['text' => 'A chatbot answers questions.'])
            ->assertOk()->assertJson(['data' => ['keywords' => ['chatbot', 'تجربة']]]);

        $letter = ['job_title' => 'Tester', 'company_name' => 'Example', 'job_description' => 'Test', 'years_experience' => 4, 'current_position' => 'Tester', 'achievements' => 'x', 'skills' => 'SQL'];
        $this->postJson('/api/career-tools/cover-letter/generate', $letter)->assertStatus(500)->assertJson(['success' => false]);
    }

    public function test_the_career_tools_may_not_invent_facts_and_keep_the_chosen_years(): void
    {
        $this->claude(...array_map(fn () => $this->says(['content' => 'Dear team', 'jobRecommendations' => [], 'recommendations' => [['suggestion' => 'New', 'current' => 'Old']]]), range(1, 7)));
        $form = ['job_title' => 'Accountant', 'company_name' => 'Example', 'job_description' => 'WPS files', 'years_experience' => 8, 'years_range' => '6-10 years', 'current_position' => 'Clerk', 'achievements' => 'x', 'skills' => ['Excel']];
        $tools = app(CareerAiService::class);
        foreach (['generateCoverLetter', 'generateInterviewPrep', 'generateSalaryNegotiation', 'generateSkillsAssessment', 'generateCareerPath', 'generateJobSearchStrategy'] as $i => $tool) {
            $tools->$tool($form);
            $this->assertStringContainsString('Never invent', $this->body($i)['messages'][0]['content'], $tool);
        }
        $this->assertStringContainsString('"years_experience": "6-10 years"', $this->body(0)['messages'][0]['content']);
        $this->assertStringNotContainsString('$50M', $this->body(1)['messages'][0]['content']);

        $linkedin = $tools->analyzeLinkedInProfile(['headline' => 'Old']);
        $this->assertSame(['', 'Old'], [$linkedin['recommendations'][0]['example'], $linkedin['recommendations'][0]['current']]);
    }
}
