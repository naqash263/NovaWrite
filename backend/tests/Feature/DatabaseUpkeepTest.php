<?php

namespace Tests\Feature;

use App\Providers\AppServiceProvider;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseUpkeepTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'database']);
    }

    public function test_only_outdated_cache_entries_are_removed(): void
    {
        Schema::create('cache', function (Blueprint $t) {
            $t->string('key')->primary();
            $t->mediumText('value');
            $t->integer('expiration');
        });
        Cache::put('fresh', 'yes', 600);
        Cache::forever('kept', 'yes');
        DB::table('cache')->insert(['key' => 'old', 'value' => 'x', 'expiration' => time() - 5]);

        $this->assertSame(1, (new AppServiceProvider($this->app))->clearOutdatedCache());
        $this->assertSame('yes', Cache::get('fresh'));
        $this->assertSame('yes', Cache::get('kept'));
    }

    public function test_the_index_migration_runs_twice_and_back(): void
    {
        Schema::create('post_tag', fn (Blueprint $t) => [$t->integer('post_id'), $t->integer('tag_id')]);
        Schema::create('issues', function (Blueprint $t) {
            $t->id();
            $t->string('slug')->unique();
            $t->index('slug');
            $t->integer('assigned_to')->nullable();
        });
        $names = fn (string $table) => collect(Schema::getIndexes($table))->pluck('name')->sort()->values()->all();
        $migration = require database_path('migrations/2026_12_31_000000_tidy_indexes.php');

        $migration->up();
        $migration->up();
        $this->assertSame(['post_tag_tag_id_index'], $names('post_tag'));
        $this->assertContains('issues_slug_unique', $names('issues'));
        $this->assertNotContains('issues_slug_index', $names('issues'));

        $migration->down();
        $this->assertContains('issues_slug_index', $names('issues'));
    }
}
