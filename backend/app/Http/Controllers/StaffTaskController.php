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
use Illuminate\Support\Facades\Storage;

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
            'photo_proof' => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
        ]);

        $task = Task::where('id', $id)
            ->where('assigned_to', $request->user()->id)
            ->firstOrFail();

        if ($task->status === TaskStatus::COMPLETED) {
            return response()->json([
                'success' => false,
                'message' => 'This task is already completed.',
            ], 422);
        }

        $commentText = trim((string) $request->input('comment', ''));
        $commentText = $commentText === '' ? null : $commentText;

        $photoPath = null;
        if ($request->hasFile('photo_proof')) {
            $file = $request->file('photo_proof');
            $safe = preg_replace('/[^A-Za-z0-9._-]/', '_', $file->getClientOriginalName());
            $filename = time() . '_' . $safe;
            $photoPath = $file->storeAs('task-proofs', $filename, 'public');
        }

        if ($commentText === null && $photoPath === null) {
            return response()->json([
                'success' => false,
                'message' => 'Add a comment or a photo.',
            ], 422);
        }

        DB::transaction(function () use ($request, $task, $photoPath, $commentText) {
            TaskComment::create([
                'task_id'     => $task->id,
                'user_id'     => $request->user()->id,
                'comment'     => $commentText,
                'photo_proof' => $photoPath,
            ]);

            $task->update([
                'status'       => TaskStatus::COMPLETED->value,
                'completed_at' => now(),
            ]);
        });

        $notified = false;
        if ($task->wasAddedToday()) {
            $title = preg_replace('/^\[[A-Za-z]+\]\s*\d+\.\s*/', '', $task->title) ?: $task->title;
            $photoUrl = $photoPath ? Storage::url($photoPath) : null;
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
