<?php

namespace App\Models;

use App\Support\Thumbnail;
use App\Traits\HasAccessControl;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Post extends Model
{
    use HasAccessControl;

    protected $appends = ['thumbnail'];

    protected $fillable = [
        'title',
        'slug',
        'excerpt',
        'content',
        'featured_image',
        'category_id',
        'user_id',
        'published_at',
        'is_published',
        'approval_status',
        'rejection_reason',
        'approved_by',
        'approved_at',
        'access_level',
        'allowed_user_ids',
        'allowed_group_ids',
        'views',
        'meta_description',
        'meta_keywords',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'is_published' => 'boolean',
            'approved_at' => 'datetime',
            'allowed_user_ids' => 'array',
            'allowed_group_ids' => 'array',
        ];
    }

    /** What visitors may see. A scheduled post is published with a future date, so it appears by itself. */
    public function scopeLive(Builder $query): void
    {
        $query->where('is_published', true)->where('approval_status', 'approved')
            ->where(fn (Builder $q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()));
    }

    /** Address of the post that replaced one taken offline, or null. */
    public static function replacementFor(string $slug): ?string
    {
        $moved = json_decode((string) @file_get_contents(resource_path('post-redirects.json')), true)[$slug] ?? null;

        return $moved && self::live()->where('slug', $moved)->exists() ? $moved : null;
    }

    /** Part of every cached list's name: it changes the moment a scheduled post goes live. */
    public static function latestLiveDate(): string
    {
        return (string) self::live()->max('published_at');
    }

    /** Address of the picture drawn from this article; null when its text was not loaded. */
    public function getThumbnailAttribute(): ?string
    {
        return isset($this->attributes['content'], $this->attributes['title'], $this->attributes['id'])
            ? Thumbnail::url('post', $this->id, $this->title, $this->content) : null;
    }

    /** What Thumbnail::draw() shows. */
    public function thumbnailPage(): array
    {
        return Thumbnail::describe($this->title, $this->content, (string) $this->category?->name, null, explode(',', (string) $this->meta_keywords));
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class);
    }

    /**
     * Get all comments for this post
     */
    public function comments()
    {
        return $this->morphMany(Comment::class, 'commentable');
    }

    /**
     * Get approved comments only
     */
    public function approvedComments()
    {
        return $this->comments()->where('is_approved', true);
    }
}
