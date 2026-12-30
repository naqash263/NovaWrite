<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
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
        $limit = now()->subHour()->getTimestamp();
        foreach (self::FOLDERS as $name => $folders) {
            $disk = Storage::disk($name);
            foreach ($folders as $folder) {
                try {
                    foreach ($disk->files($folder) as $file) {
                        if ($disk->lastModified($file) < $limit) {
                            $disk->delete($file);
                        }
                    }
                } catch (\Throwable $e) {
                    Log::warning('Visitor files not cleared in '.$folder.': '.$e->getMessage());
                }
            }
        }
    }
}
