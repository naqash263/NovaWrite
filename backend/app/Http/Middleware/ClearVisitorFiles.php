<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Files made for visitors by the free tools are only there for the download.
 * With each use of a tool, everything older than an hour is removed.
 * There is no scheduler on the server, so the tools clean up after themselves.
 */
class ClearVisitorFiles
{
    /** Only folders that nothing but the tools writes to. */
    private const FOLDERS = [
        'public' => [
            'converted-documents', 'converted-files', 'compressed-images', 'resized', 'text-images', 'temp',
            'watermark-removal/original', 'watermark-removal/processed',
        ],
        'local' => ['temp'],
    ];

    public function handle(Request $request, Closure $next)
    {
        // Not in terminate(): the live server ends the request once the answer is sent.
        $this->clear();

        return $next($request);
    }

    private function clear(): void
    {
        $limit = time() - 3600;
        foreach (self::FOLDERS as $disk => $folders) {
            // The live site can have two copies: a deploy copies the storage folder next to the API,
            // while the saved settings may still name the first one.
            $roots = [Storage::disk($disk)->path(''), storage_path($disk === 'public' ? 'app/public' : 'app/private')];
            foreach ($roots as $root) {
                foreach ($folders as $folder) {
                    foreach (glob(rtrim($root, '/')."/{$folder}/*") ?: [] as $file) {
                        // "@": another visitor's request may have removed it a moment ago
                        if (is_file($file) && @filemtime($file) < $limit) {
                            @unlink($file);
                        }
                    }
                }
            }
        }
    }
}
