<?php

namespace App\Http\Controllers;

use App\Models\Issue;
use App\Models\Post;
use App\Support\Thumbnail;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/** Pictures of articles and cases: drawn on the first request (App\Support\Thumbnail), then kept in storage/app/thumbs. */
class ThumbnailController extends Controller
{
    public function show(string $type, string $file): BinaryFileResponse|RedirectResponse
    {
        abort_unless(preg_match('~^(\d{1,9})-([0-9a-f]{10})(-s|-art)?\.webp$~', $file, $m) === 1 && Thumbnail::supported(), 404);
        [$id, $hash, $variant] = [(int) $m[1], $m[2], $m[3] ?? ''];
        $folder = storage_path('app/thumbs');
        $path = "$folder/$type-$file";

        if (! is_file($path)) {
            // Only what every visitor may read
            $record = $type === 'post'
                ? Post::with('category')->live()->where(fn ($q) => $q->whereNull('access_level')->orWhereIn('access_level', ['public', '']))->findOrFail($id)
                : Issue::with('category')->listed()->findOrFail($id);
            $now = basename($record->thumbnail, '.webp');
            if ($now !== "$id-$hash") {
                return redirect("/api/thumbs/$type/$now$variant.webp")->header('Cache-Control', 'public, max-age=300');
            }
            if (! is_dir($folder)) {
                @mkdir($folder, 0775, true);
            }
            // The page has changed: its earlier pictures are of no use
            foreach (glob("$folder/$type-$id-*") ?: [] as $old) {
                if (! str_starts_with(basename($old), "$type-$id-$hash")) {
                    @unlink($old);
                }
            }
            $new = tempnam($folder, 'new');
            file_put_contents($new, Thumbnail::draw($record->thumbnailPage(), $id, $variant));
            chmod($new, 0644);
            rename($new, $path);
        }

        return response()->file($path, ['Content-Type' => 'image/webp', 'Cache-Control' => 'public, max-age=31536000, immutable']);
    }
}
