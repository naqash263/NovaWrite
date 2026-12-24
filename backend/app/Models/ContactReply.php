<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class ContactReply extends Model
{
    /** sent_by is the route that accepted the email: smtp or server. */
    protected $fillable = ['contact_id', 'subject', 'body', 'sent_by'];

    /** Migrations run separately from deploys, so the table can be missing for a while. */
    public static function ready(): bool
    {
        return Schema::hasTable('contact_replies');
    }
}
