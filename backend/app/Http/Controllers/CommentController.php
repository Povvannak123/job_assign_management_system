<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskComment;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    public function store(Request $request, $taskId)
    {
        $request->validate([
            'comment'     => 'nullable|string',
            'photo_proof' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        $task = Task::where('id', $taskId)
            ->where('assigned_to', $request->user()->id)
            ->firstOrFail();

        $uploadError = $_FILES['photo_proof']['error'] ?? UPLOAD_ERR_NO_FILE;
        if ($uploadError !== UPLOAD_ERR_NO_FILE && $uploadError !== UPLOAD_ERR_OK) {
            return response()->json([
                'success' => false,
                'message' => 'The photo could not be uploaded. Use a JPG or PNG under 5MB.',
            ], 422);
        }

        $photo = $request->hasFile('photo_proof')
            ? TaskComment::attributesFromUpload($request->file('photo_proof'))
            : [];

        if (!$request->filled('comment') && $photo === []) {
            return response()->json([
                'success' => false,
                'message' => 'Comment text or photo proof is required.',
            ], 422);
        }

        $comment = TaskComment::create([
            'task_id' => $task->id,
            'user_id' => $request->user()->id,
            'comment' => $request->comment,
            ...$photo,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Comment added successfully.',
            'data'    => [
                'id'              => $comment->id,
                'task_id'         => $comment->task_id,
                'user_id'         => $comment->user_id,
                'comment'         => $comment->comment,
                'photo_proof'     => $comment->photo_proof,
                'created_at'      => $comment->created_at,
            ],
        ], 201);
    }
}
