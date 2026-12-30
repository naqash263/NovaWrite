<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GeminiApiKey;
use App\Models\UserApiKey;
use App\Services\CareerAiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class KeywordExtractorController extends Controller
{
    protected $careerAiService;

    public function __construct(CareerAiService $careerAiService)
    {
        $this->careerAiService = $careerAiService;
    }

    public function extract(Request $request)
    {
        $request->validate([
            'text' => 'required|string|min:10|max:10000',
            'maxKeywords' => 'nullable|integer|min:5|max:50',
            'includeRelated' => 'nullable|boolean',
        ], [
            'text.required' => 'Please provide text to extract keywords from.',
            'text.min' => 'Text must be at least 10 characters long.',
            'text.max' => 'Text must not exceed 10,000 characters.',
        ]);

        try {
            $text = $request->input('text');
            $maxKeywords = $request->input('maxKeywords', 10);
            $includeRelated = $request->input('includeRelated', false);

            // Get available API key
            $apiKey = $this->getAvailableApiKey();
            if (! \App\Services\AiTextService::ready($apiKey)) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI service is temporarily unavailable. Please try again later.'
                ], 503);
            }

            // Prepare prompt for Gemini
            $prompt = "Extract the most important keywords from the following text. ";
            $prompt .= "Return only valid JSON in this form: {\"keywords\": [\"first keyword\", \"second keyword\"]}. ";
            $prompt .= "Focus on the main topics, concepts, and important terms. ";
            $prompt .= "Extract up to {$maxKeywords} keywords. ";
            
            if ($includeRelated) {
                $prompt .= "Also include related keywords and synonyms. ";
            }
            
            $prompt .= "\n\nText:\n{$text}";

            // Call Gemini API
            $response = $this->careerAiService->callGeminiApi($apiKey, $prompt);

            // Parse response
            $keywords = array_slice($this->parseKeywords($response), 0, (int) $maxKeywords);

            // Increment API usage
            $apiKey?->incrementUsage();

            return response()->json([
                'success' => true,
                'message' => 'Keywords extracted successfully',
                'data' => [
                    'keywords' => $keywords,
                    'count' => count($keywords),
                    'text_length' => strlen($text),
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Keyword extraction error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to extract keywords: ' . $e->getMessage()
            ], 500);
        }
    }

    private function getAvailableApiKey()
    {
        try {
            // The visitor's own key first, then the shared one
            $user = auth('api')->user();
            $own = $user ? UserApiKey::where('user_id', $user->id)->where('is_active', true)->whereRaw('used_requests < max_requests')->first() : null;

            return $own ?? GeminiApiKey::active()->withRemainingRequests()->first();
        } catch (\Exception $e) {
            Log::warning('Error getting API key: ' . $e->getMessage());
            return null;
        }
    }

    private function parseKeywords($response)
    {
        if (is_array($response)) {
            // The JSON we asked for, or a bare list
            $keywords = array_filter((array) ($response['keywords'] ?? $response), 'is_string');
        } else {
            // Plain text: remove markdown code blocks, then split. The comma inside 38,000 stays.
            $text = preg_replace('/```[a-z]*\n?/', '', (string) $response);
            $keywords = preg_split('/[;\n\r|•،]|,(?!(?<=\d,)\d{3}(?!\d))/u', $text);
        }
        
        // Clean and filter keywords
        $keywords = array_map(function($keyword) {
            return trim($keyword);
        }, $keywords);

        // Remove empty values and duplicates
        $keywords = array_filter($keywords, function($keyword) {
            return !empty($keyword) && mb_strlen($keyword) > 1;
        });

        // Remove duplicates (case-insensitive)
        $keywords = array_unique(array_map('mb_strtolower', $keywords));
        $keywords = array_values($keywords);

        return $keywords;
    }
}

