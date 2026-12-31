<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Indexes for links between tables that pages really follow, and one index instead of two on each slug.
 * Can run again without harm. Run on the live site with the action "tidy-database".
 */
return new class extends Migration
{
    private const ADD = [
        'post_tag' => 'tag_id', // the primary key starts with post_id, so finding the posts of a tag read the whole table
        'contact_replies' => 'contact_id',
        'workflow_downloads' => 'workflow_file_id',
        'workflow_files' => 'file_id',
        'user_api_keys' => 'user_id',
        'files' => 'user_id',
        'contacts' => 'file_id',
        'issues' => 'assigned_to',
    ];

    /** The unique index on the same column does the same work. */
    private const DOUBLE = ['issues' => 'slug', 'projects' => 'slug', 'categories' => 'slug', 'workflows' => 'slug', 'workflow_categories' => 'slug', 'ad_sense_settings' => 'key'];

    public function up(): void
    {
        foreach (self::ADD as $table => $column) {
            if (DB::getSchemaBuilder()->hasColumn($table, $column)) {
                DB::statement("CREATE INDEX IF NOT EXISTS {$table}_{$column}_index ON {$table} ({$column})");
            }
        }
        foreach (self::DOUBLE as $table => $column) {
            DB::statement("DROP INDEX IF EXISTS {$table}_{$column}_index");
        }
    }

    public function down(): void
    {
        foreach (self::ADD as $table => $column) {
            DB::statement("DROP INDEX IF EXISTS {$table}_{$column}_index");
        }
        foreach (self::DOUBLE as $table => $column) {
            if (DB::getSchemaBuilder()->hasColumn($table, $column)) {
                DB::statement("CREATE INDEX IF NOT EXISTS {$table}_{$column}_index ON {$table} (\"{$column}\")");
            }
        }
    }
};
