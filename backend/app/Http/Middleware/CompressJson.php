<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** The web server compresses files but not JSON answers, so larger ones are compressed here. */
class CompressJson
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        if (! $response instanceof JsonResponse || $response->headers->has('Content-Encoding')) {
            return $response;
        }
        $response->setVary('Accept-Encoding', false);
        $body = (string) $response->getContent();
        if (strlen($body) < 2048 || ! in_array('gzip', $request->getEncodings(), true) || ini_get('zlib.output_compression')) {
            return $response;
        }
        $response->headers->set('Content-Encoding', 'gzip');
        $response->headers->remove('Content-Length');

        return $response->setContent(gzencode($body, 6));
    }
}
