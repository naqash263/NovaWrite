<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Researched community cases: a short answer and the sources it rests on. */
return new class extends Migration
{
    public function up(): void
    {
        foreach (['summary' => 'text', 'sources' => 'json'] as $column => $type) {
            if (! Schema::hasColumn('issues', $column)) {
                Schema::table('issues', fn (Blueprint $table) => $table->{$type}($column)->nullable());
            }
        }
    }

    public function down(): void
    {
        Schema::table('issues', fn (Blueprint $table) => $table->dropColumn(['summary', 'sources']));
    }
};
