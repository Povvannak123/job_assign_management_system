<?php

namespace App\Http\Controllers;

use App\Models\Task;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /** Alerts for tasks added today, for both staff and admin. */
    public function index(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->latest()
            ->limit(200)
            ->get();

        $taskIds = $notifications
            ->map(fn ($n) => $n->data['task_id'] ?? null)
            ->filter()
            ->unique()
            ->values();

        $addedToday = Task::whereIn('id', $taskIds)->get()
            ->filter(fn (Task $task) => $task->wasAddedToday())
            ->keyBy('id');

        $visible = $notifications
            ->filter(fn ($n) => $addedToday->has($n->data['task_id'] ?? null))
            ->take(50)
            ->map(fn ($n) => [
                'id'         => $n->id,
                'data'       => $n->data,
                'read_at'    => $n->read_at,
                'created_at' => $n->created_at,
            ])
            ->values();

        return response()->json([
            'success' => true,
            'data'    => $visible,
            'unread'  => $visible->whereNull('read_at')->count(),
        ]);
    }

    /** Staff: mark one as read */
    public function markRead(Request $request, $id)
    {
        $n = $request->user()->notifications()->findOrFail($id);
        $n->markAsRead();
        return response()->json(['success' => true]);
    }

    /** Staff: mark all as read */
    public function markAllRead(Request $request)
    {
        $request->user()->unreadNotifications->markAsRead();
        return response()->json(['success' => true]);
    }
}
