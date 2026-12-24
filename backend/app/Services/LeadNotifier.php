<?php

namespace App\Services;

use App\Models\Contact;
use App\Models\EmailQueue;
use Illuminate\Support\Facades\Log;
use Throwable;

/** Tells the owner about a new enquiry, and the sender that it arrived. The lead is already saved. */
class LeadNotifier
{
    public function __construct(private DirectMailer $mailer, private EmailService $emails) {}

    /** Runs once the visitor has their answer, so a slow mail server never keeps them waiting. */
    public function notifyAfterResponse(Contact $contact): void
    {
        app()->terminating(function () use ($contact) {
            try {
                $this->notifyOwner($contact);
                $this->confirmToSender($contact);
            } catch (Throwable $e) {
                report($e);
            }
        });
    }

    public function notifyOwner(Contact $contact): bool
    {
        $lines = array_filter([
            'Name: '.$contact->name,
            'Email: '.$contact->email,
            $contact->phone ? 'Phone: '.$contact->phone : null,
            $contact->company ? 'Company: '.$contact->company : null,
            'Type: '.ucfirst((string) $contact->inquiry_type),
            $contact->source ? 'Came from: '.$contact->source : null,
            $contact->file_id ? 'Attachment: yes, open the lead to see it' : null,
        ]);
        $body = "New enquiry from naqashthaheem.com. Reply to this email to answer.\n\n".implode("\n", $lines)
            ."\n\nSubject: {$contact->subject}\n\n{$contact->message}\n\nAll enquiries: ".rtrim(config('app.url'), '/').'/admin/leads';

        try {
            $route = $this->mailer->send(DirectMailer::OWNER, 'New enquiry: '.$contact->subject, $body, false, $contact->email, $contact->name);
            $this->record('contact_form', DirectMailer::OWNER, $contact, $route);

            return true;
        } catch (Throwable $e) {
            $this->record('contact_form', DirectMailer::OWNER, $contact, null, $e->getMessage());

            return $this->emails->sendTemplateEmail('contact_form', [
                'contact_name' => $contact->name,
                'contact_email' => $contact->email,
                'contact_phone' => $contact->phone ?? 'Not provided',
                'contact_company' => $contact->company ?? 'Not provided',
                'contact_subject' => $contact->subject,
                'contact_message' => $contact->message,
                'inquiry_type' => ucfirst((string) $contact->inquiry_type),
                'submission_date' => $contact->created_at->format('F j, Y \a\t g:i A'),
                'app_name' => config('app.name'),
                'app_url' => config('app.url'),
                'contact_id' => $contact->id,
            ], DirectMailer::OWNER, 'Naqash Thaheem', null, direct: false);
        }
    }

    /** Repeats nothing the sender typed, so the form cannot be used to send someone a stranger's text. */
    public function confirmToSender(Contact $contact): bool
    {
        if (strcasecmp($contact->email, DirectMailer::OWNER) === 0) {
            return false;
        }
        try {
            $this->mailer->send($contact->email, 'I received your message', "Hello,\n\nThank you for writing to me through naqashthaheem.com. Your message has arrived and I will reply by email.\n\nTo add something, reply to this email.\n\nNaqash Thaheem\nTechnical Project Manager\nhttps://naqashthaheem.com\n\nIf you did not send a message, you can ignore this email.", false, DirectMailer::OWNER, 'Naqash Thaheem');

            return true;
        } catch (Throwable) {
            return false;
        }
    }

    private function record(string $action, string $to, Contact $contact, ?string $route, ?string $error = null): void
    {
        try {
            EmailQueue::create([
                'action' => $action,
                'recipient_email' => $to,
                'recipient_name' => 'Naqash Thaheem',
                'details' => ['contact_id' => $contact->id],
                'status' => $route ? 'completed' : 'failed',
                'last_error' => $error,
                'attempts' => 1,
                'max_attempts' => 1,
                'completed_at' => $route ? now() : null,
                'provider_name' => $route,
            ]);
        } catch (Throwable $e) {
            Log::warning('Email record not saved: '.$e->getMessage());
        }
    }
}
