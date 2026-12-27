<?php

namespace App\Models;

use App\Support\Thumbnail;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Str;

class Issue extends Model
{
    /** Shown under every researched case; the page (IssueDetail.tsx) says the same. */
    public const RESEARCH_NOTE = 'This case was researched and written with the help of AI from the public sources above. Each source was opened and checked on the day of publishing. Test changes on a copy before you use them on a live system.';

    /** Shown in place of an answer that was taken back; IssueDetail.tsx says the same. */
    public const REVIEW_NOTE = 'The answer to this case was taken back because it could not be confirmed. It will return after a check against the official documentation.';

    protected $fillable = [
        'title',
        'slug',
        'description',
        'summary',
        'sources',
        'user_id',
        'guest_name',
        'guest_email',
        'category_id',
        'status',
        'priority',
        'assigned_to',
        'labels',
        'views_count',
        'upvotes_count',
        'comments_count',
        'is_pinned',
        'is_locked',
        'resolution_notes',
        'resolved_at',
        'resolved_by',
        'merged_into',
        'ip_address',
    ];

    protected $hidden = ['guest_email', 'ip_address'];

    /** Lets the page ask a guest for the email they used, without showing it. */
    protected $appends = ['has_guest_email', 'thumbnail'];

    protected $casts = [
        'labels' => 'array',
        'sources' => 'array',
        'views_count' => 'integer',
        'upvotes_count' => 'integer',
        'comments_count' => 'integer',
        'is_pinned' => 'boolean',
        'is_locked' => 'boolean',
        'resolved_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($issue) {
            if (empty($issue->slug)) {
                $issue->slug = static::generateUniqueSlug($issue->title);
            }
        });

        static::updating(function ($issue) {
            if ($issue->isDirty('title') && empty($issue->slug)) {
                $issue->slug = static::generateUniqueSlug($issue->title, $issue->id);
            }
        });
    }

    protected static function generateUniqueSlug($title, $ignoreId = null)
    {
        $slug = Str::slug($title);
        $originalSlug = $slug;
        $counter = 1;

        while (static::where('slug', $slug)->when($ignoreId, function ($query, $id) {
            return $query->where('id', '!=', $id);
        })->exists()) {
            $slug = $originalSlug . '-' . $counter;
            $counter++;
        }

        return $slug;
    }

    /** Address of the picture drawn from this case; null when its text was not loaded. */
    public function getThumbnailAttribute(): ?string
    {
        return isset($this->attributes['description'], $this->attributes['title'], $this->attributes['id'])
            ? Thumbnail::url('case', $this->id, $this->title, $this->thumbnailText(), $this->labels ?? []) : null;
    }

    /** What Thumbnail::draw() shows. */
    public function thumbnailPage(): array
    {
        return Thumbnail::describe($this->title, $this->thumbnailText(), (string) $this->category?->name, $this->labels ?? []);
    }

    /** The answer comes first; one that was taken back must not appear in a picture either. */
    private function thumbnailText(): string
    {
        return ($this->isUnderReview() ? '' : $this->resolution_notes).$this->description;
    }

    public function getHasGuestEmailAttribute(): bool
    {
        return ! empty($this->attributes['guest_email']);
    }

    /**
     * Get the user who created the issue
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the category
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(IssueCategory::class);
    }

    /**
     * Get the assigned user
     */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /**
     * Get the user who resolved the issue
     */
    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    /**
     * Get the issue this was merged into
     */
    public function mergedInto(): BelongsTo
    {
        return $this->belongsTo(Issue::class, 'merged_into');
    }

    /** Its answer was found to be faulty: the page stays, without the answer, out of lists and search engines. */
    public function isUnderReview(): bool
    {
        return $this->status === 'closed' && $this->is_locked && ! $this->merged_into;
    }

    /** What visitors and search engines are shown: no merged cases and none under review. */
    public function scopeListed($query)
    {
        return $query->whereNull('merged_into')->whereNot(fn ($q) => $q->where('status', 'closed')->where('is_locked', true));
    }

    /** The case that replaced this one, through later merges too; null when this case was not merged. */
    public function mergedTarget(): ?self
    {
        $case = $this;
        for ($seen = [$this->id]; $case->merged_into; $seen[] = $case->id) {
            $case = self::find($case->merged_into);
            if (! $case || in_array($case->id, $seen, true)) {
                return null;
            }
        }

        return $case === $this ? null : $case;
    }

    /**
     * Get issues that were merged into this issue
     */
    public function mergedIssues(): HasMany
    {
        return $this->hasMany(Issue::class, 'merged_into');
    }

    /**
     * Get all upvotes for this issue
     */
    public function upvotes(): HasMany
    {
        return $this->hasMany(IssueUpvote::class);
    }

    /**
     * Get all assignments for this issue
     */
    public function assignments(): HasMany
    {
        return $this->hasMany(IssueAssignment::class);
    }

    /**
     * Get all comments for this issue
     */
    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable');
    }

    /**
     * Get approved comments only
     */
    public function approvedComments(): MorphMany
    {
        return $this->comments()->where('is_approved', true);
    }

    /**
     * Check if a user has upvoted this issue
     */
    public function isUpvotedBy(?int $userId, ?string $guestIp = null): bool
    {
        if ($userId) {
            return $this->upvotes()->where('user_id', $userId)->exists();
        }
        
        if ($guestIp) {
            return $this->upvotes()->where('guest_ip', $guestIp)->exists();
        }
        
        return false;
    }

    /**
     * Get the author name (user name or guest name)
     */
    public function getAuthorNameAttribute(): string
    {
        return $this->user ? $this->user->name : ($this->guest_name ?? 'Anonymous');
    }

    /**
     * Increment views count
     */
    public function incrementViews(): void
    {
        // A visit is not a change of the case: its date must stay
        static::withoutTimestamps(fn () => $this->increment('views_count'));
    }

    /**
     * Increment upvotes count
     */
    public function incrementUpvotesCount(): void
    {
        $this->increment('upvotes_count');
    }

    /**
     * Decrement upvotes count
     */
    public function decrementUpvotesCount(): void
    {
        $this->decrement('upvotes_count');
    }

    /**
     * Increment comments count
     */
    public function incrementCommentsCount(): void
    {
        $this->increment('comments_count');
    }

    /**
     * Decrement comments count (with safeguard to prevent negative values)
     */
    public function decrementCommentsCount(): void
    {
        if ($this->comments_count > 0) {
            $this->decrement('comments_count');
        } else {
            // If count is already 0 or negative, recalculate from actual comments
            $this->recalculateCommentsCount();
        }
    }
    
    /**
     * Recalculate comments count from actual comments
     */
    public function recalculateCommentsCount(): void
    {
        $actualCount = $this->comments()->where('is_approved', true)->count();
        $this->update(['comments_count' => max(0, $actualCount)]);
    }

    /**
     * Mark issue as resolved
     */
    public function markAsResolved(int $resolvedBy, string $notes = null): void
    {
        $this->update([
            'status' => 'resolved',
            'resolved_at' => now(),
            'resolved_by' => $resolvedBy,
            'resolution_notes' => $notes,
        ]);
    }

    /**
     * Scope: Get open issues
     */
    public function scopeOpen($query)
    {
        return $query->where('status', 'open');
    }

    /**
     * Scope: Get resolved issues
     */
    public function scopeResolved($query)
    {
        return $query->where('status', 'resolved');
    }

    /**
     * Scope: Get by priority
     */
    public function scopeByPriority($query, string $priority)
    {
        return $query->where('priority', $priority);
    }

    /**
     * Scope: Get pinned issues first
     */
    public function scopeOrderByPinned($query)
    {
        return $query->orderBy('is_pinned', 'desc');
    }
}
