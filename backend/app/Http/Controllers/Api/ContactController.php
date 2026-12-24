<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LeadNotifier;
use App\Services\ContactAiService;
use App\Models\Contact;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class ContactController extends Controller
{
    protected $leads;
    protected $aiService;

    public function __construct(LeadNotifier $leads, ContactAiService $aiService)
    {
        $this->leads = $leads;
        $this->aiService = $aiService;
    }

    /**
     * Submit contact form
     */
    public function submit(Request $request): JsonResponse
    {
        // A field people never see: only programs fill it in. Answer as usual, store nothing.
        if ($request->filled('website')) {
            return response()->json(['success' => true, 'message' => 'Thank you for your message!'], 201);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:20',
            'company' => 'nullable|string|max:255',
            'subject' => 'required|string|max:255',
            'message' => 'required|string|min:10|max:5000',
            'inquiry_type' => 'nullable|string|in:general,consultation,project,partnership,other',
            'file_id' => 'nullable|integer|exists:files,id',
            'source' => 'nullable|string|max:120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            // AI-powered inquiry type detection if not provided
            $inquiryType = $request->inquiry_type;
            if (!$inquiryType || $inquiryType === 'general') {
                $aiAnalysis = $this->aiService->analyzeInquiry($request->message, $request->subject);
                $inquiryType = $aiAnalysis['inquiry_type'] ?? 'general';
            }

            // Store contact submission
            $contact = Contact::create([
                'name' => $request->name,
                'email' => $request->email,
                'phone' => $request->phone,
                'company' => $request->company,
                'subject' => $request->subject,
                'message' => $request->message,
                'inquiry_type' => $inquiryType,
                'file_id' => $request->file_id,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ] + self::sourceAttribute($request->source));

            $this->leads->notifyAfterResponse($contact);

            return response()->json([
                'success' => true,
                'message' => 'Thank you for your message! I\'ll get back to you within 24 hours.',
                'data' => [
                    'id' => $contact->id,
                    'submitted_at' => $contact->created_at->toIso8601String(),
                ]
            ], 201);

        } catch (\Exception $e) {
            Log::error('Contact form submission failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Something went wrong. Please try again later.',
            ], 500);
        }
    }

    /**
     * Analyze contact form message with AI
     */
    public function analyze(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'message' => 'required|string|min:10|max:5000',
            'subject' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $analysis = $this->aiService->analyzeInquiry($request->message, $request->subject ?? '');
            $sentiment = $this->aiService->analyzeSentiment($request->message);
            $suggestions = $this->aiService->getSuggestions($request->message);

            return response()->json([
                'success' => true,
                'data' => [
                    'inquiry_type' => $analysis['inquiry_type'],
                    'confidence' => $analysis['confidence'],
                    'keywords' => $analysis['keywords'],
                    'urgency' => $analysis['urgency'],
                    'sentiment' => $sentiment,
                    'suggestions' => $suggestions,
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Contact AI analysis failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'AI analysis temporarily unavailable',
            ], 500);
        }
    }

    /**
     * The contacts.source column is added by a migration; skip it if that has not run yet
     * so a pending migration can never block enquiries.
     */
    public static function sourceAttribute(?string $source): array
    {
        return $source !== null && Schema::hasColumn('contacts', 'source') ? ['source' => $source] : [];
    }
}

