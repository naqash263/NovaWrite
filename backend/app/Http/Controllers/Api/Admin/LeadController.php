<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\ContactReply;
use App\Models\WorkflowDownload;
use App\Services\DirectMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Admin inbox for enquiries (contact form + consultation bookings, both stored in
 * contacts) and for the marketing opt-ins collected by workflow downloads.
 */
class LeadController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Contact::query()->orderByDesc('created_at');

        $hasReplies = ContactReply::ready();
        if ($hasReplies) {
            $query->withCount('replies');
        }
        if ($request->status === 'unanswered') {
            $query->when($hasReplies, fn ($q) => $q->doesntHave('replies'));
        } elseif ($request->filled('status')) {
            $query->where('is_read', $request->status === 'read');
        }
        if ($request->filled('inquiry_type')) {
            $query->where('inquiry_type', $request->inquiry_type);
        }
        if ($request->filled('search')) {
            $term = '%' . mb_strtolower($request->search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(company) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(subject) LIKE ?', [$term]);
            });
        }

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);

        return response()->json($query->paginate($perPage));
    }

    public function stats(): JsonResponse
    {
        $hasSource = Schema::hasColumn('contacts', 'source');

        return response()->json([
            'total' => Contact::count(),
            'unread' => Contact::where('is_read', false)->count(),
            'last_30_days' => Contact::where('created_at', '>=', now()->subDays(30))->count(),
            'by_type' => Contact::select('inquiry_type', DB::raw('COUNT(*) as total'))
                ->groupBy('inquiry_type')->pluck('total', 'inquiry_type'),
            'top_sources' => $hasSource
                ? Contact::whereNotNull('source')->select('source', DB::raw('COUNT(*) as total'))
                    ->groupBy('source')->orderByDesc('total')->limit(10)->get()
                : [],
            'subscribers' => Schema::hasTable('workflow_downloads')
                ? WorkflowDownload::where('marketing_opt_in', true)->whereNotNull('email')->where('email', '<>', '')->distinct()->count('email')
                : 0,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $contact = Contact::with('file')->findOrFail($id);
        if (!$contact->is_read) {
            $contact->update(['is_read' => true, 'read_at' => now()]);
        }

        if (ContactReply::ready()) {
            $contact->load('replies');
        }

        return response()->json($contact);
    }

    /** Emails an answer to the person who wrote. The owner gets a copy, and their answer comes back by email. */
    public function reply(Request $request, int $id, DirectMailer $mailer): JsonResponse
    {
        $data = $request->validate(['subject' => 'required|string|max:200', 'message' => 'required|string|min:2|max:10000']);
        $contact = Contact::findOrFail($id);

        $quoted = preg_replace('/^/m', '> ', str_replace("\r\n", "\n", $contact->message));
        $body = str_replace("\r\n", "\n", trim($data['message']))."\n\n\nOn ".$contact->created_at->format('j F Y')." you wrote:\n".$quoted;
        try {
            $route = $mailer->send($contact->email, $data['subject'], $body, false, DirectMailer::OWNER, 'Naqash Thaheem');
        } catch (\Throwable) {
            return response()->json(['message' => 'The email could not be sent. Your text is still here: try again, or use your email app.'], 502);
        }

        // A separate email, because the server's mail program drops hidden copies
        app()->terminating(function () use ($mailer, $contact, $data, $body) {
            try {
                $mailer->send(DirectMailer::OWNER, 'Copy: '.$data['subject'], "You sent this to {$contact->name} ({$contact->email}).\n\n".$body);
            } catch (\Throwable $e) {
                report($e);
            }
        });

        $reply = null;
        try {
            // The email has left: a problem here must not make the owner send it twice
            if (ContactReply::ready()) {
                $reply = $contact->replies()->create(['subject' => $data['subject'], 'body' => trim($data['message']), 'sent_by' => $route]);
            }
            $contact->update(['is_read' => true, 'read_at' => $contact->read_at ?? now()]);
        } catch (\Throwable $e) {
            report($e);
        }

        return response()->json(['reply' => $reply, 'saved' => $reply !== null], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['is_read' => 'required|boolean']);
        $contact = Contact::findOrFail($id);
        $contact->update(['is_read' => $data['is_read'], 'read_at' => $data['is_read'] ? now() : null]);

        return response()->json($contact);
    }

    public function destroy(int $id): JsonResponse
    {
        Contact::findOrFail($id)->delete();

        return response()->json(['success' => true]);
    }

    /** People who ticked "send me updates" when downloading a workflow (latest opt-in per email). */
    public function subscribers(Request $request): JsonResponse
    {
        if (!Schema::hasTable('workflow_downloads')) {
            return response()->json(['data' => [], 'total' => 0]);
        }

        $rows = WorkflowDownload::query()
            ->where('marketing_opt_in', true)
            ->whereNotNull('email')->where('email', '<>', '')
            ->select('email', DB::raw('MAX(created_at) as last_opt_in'), DB::raw('COUNT(*) as downloads'))
            ->groupBy('email')
            ->orderByDesc('last_opt_in')
            ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

        return response()->json($rows);
    }
}
