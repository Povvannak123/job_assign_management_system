<?php

namespace App\Http\Controllers;

use App\Models\TaskComment;
use Illuminate\Support\Facades\Storage;

class ProofController extends Controller
{
    public function show(string $token)
    {
        $comment = TaskComment::where('photo_token', $token)->firstOrFail();

        if ($comment->photo_blob) {
            $bytes = base64_decode($comment->photo_blob, true);
            if ($bytes === false) {
                abort(404);
            }

            return response($bytes, 200, [
                'Content-Type' => $comment->photo_mime ?: 'image/jpeg',
                'Cache-Control' => 'public, max-age=86400',
            ]);
        }

        $path = $comment->getRawOriginal('photo_proof');
        if ($path && Storage::disk('public')->exists($path)) {
            return response()->file(Storage::disk('public')->path($path));
        }

        abort(404);
    }
}
