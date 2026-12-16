<?php

namespace App\Http\Controllers;

use App\Enums\TaskStatus;
use App\Enums\UserRole;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\User;
use App\Notifications\TaskCompletedNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StaffTaskController extends Controller
{
    public function index(Request $request)
    {
        $query = Task::with(['creator:id,name', 'comments.user:id,name'])
            ->where('assigned_to', $request->user()->id);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $tasks = $query->orderBy('due_date', 'asc')->get();

        return response()->json([
            'success' => true,
            'data'    => $tasks,
        ]);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:in_progress,completed',
        ]);

        if ($request->status === TaskStatus::COMPLETED->value) {
            return response()->json([
                'success' => false,
                'message' => 'Add a comment or a photo to complete this task.',
            ], 422);
        }

        $task = Task::where('id', $id)
            ->where('assigned_to', $request->user()->id)
            ->firstOrFail();

        DB::transaction(function () use ($request, $task) {
            $data = ['status' => $request->status];

            if ($request->status === TaskStatus::COMPLETED->value) {
                $data['completed_at'] = now();
            }

            $task->update($data);
        });

        return response()->json([
            'success' => true,
            'message' => 'Task status updated.',
            'data'    => $task->fresh(),
        ]);
    }

    /**
     * Staff finish a task with a comment, a photo, or both.
     * Every active admin is notified with what was sent.
     */
    public function complete(Request $request, $id)
    {
        $request->validate([
            'comment'     => 'nullable|string|max:2000',
            'photo_proof' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        $task = Task::where('id', $id)
            ->where('assigned_to', $request->user()->id)
            ->first();

        if (!$task) {
            return response()->json([
                'success' => false,
                'message' => 'This task is not assigned to you.',
            ], 403);
        }

        if ($task->status === TaskStatus::COMPLETED) {
            return response()->json([
                'success' => false,
                'message' => 'This task is already completed.',
            ], 422);
        }

        $commentText = trim((string) $request->input('comment', ''));
        $commentText = $commentText === '' ? null : $commentText;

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

        if ($commentText === null && $photo === []) {
            return response()->json([
                'success' => false,
                'message' => 'Add a comment or a photo.',
            ], 422);
        }

        $comment = null;
        DB::transaction(function () use ($request, $task, $photo, $commentText, &$comment) {
            $comment = TaskComment::create([
                'task_id' => $task->id,
                'user_id' => $request->user()->id,
                'comment' => $commentText,
                ...$photo,
            ]);

            $task->update([
                'status'       => TaskStatus::COMPLETED->value,
                'completed_at' => now(),
            ]);
        });

        $notified = false;
        if ($task->wasAddedToday()) {
            $title = preg_replace('/^\[[A-Za-z]+\]\s*\d+\.\s*/', '', $task->title) ?: $task->title;
            $photoUrl = $comment?->photo_proof;
            $staffName = $request->user()->name;

            User::where('role', UserRole::ADMIN)
                ->where('is_active', true)
                ->get()
                ->each(function (User $admin) use ($task, $title, $staffName, $commentText, $photoUrl) {
                    $admin->notify(new TaskCompletedNotification(
                        taskId: $task->id,
                        taskTitle: $title,
                        staffName: $staffName,
                        comment: $commentText,
                        photoUrl: $photoUrl,
                    ));
                });
            $notified = true;
        }

        return response()->json([
            'success' => true,
            'message' => $notified
                ? 'Task completed. The admin has been notified.'
                : 'Task completed.',
            'data'    => $task->fresh(),
        ]);
    }
}
