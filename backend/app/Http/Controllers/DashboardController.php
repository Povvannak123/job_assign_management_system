<?php

namespace App\Http\Controllers;

use App\Enums\TaskStatus;
use App\Enums\UserRole;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'date' => 'nullable|date',
        ]);

        $selected = $request->filled('date')
            ? $request->date('date')->startOfDay()
            : today();
        $date = $selected->toDateString();
        $previousDay = $selected->copy()->subDay()->toDateString();
        $isPast = $date < today()->toDateString();

        $tasks = Task::with(['assignedUser:id,name', 'creator:id,name'])
            ->whereDate('due_date', $date)
            ->orderBy('id')
            ->get();

        $completed  = $tasks->where('status', TaskStatus::COMPLETED)->count();
        $inProgress = $tasks->where('status', TaskStatus::IN_PROGRESS)->count();
        $notStarted = $tasks->where('status', TaskStatus::NOT_STARTED)->count();

        // On a past day, unfinished tasks from that day are overdue.
        // On today, the card shows unfinished tasks left from the day before.
        $overdueTasks = $isPast
            ? $tasks->where('status', '!=', TaskStatus::COMPLETED)->values()
            : Task::with(['assignedUser:id,name', 'creator:id,name'])
                ->whereDate('due_date', $previousDay)
                ->where('status', '!=', TaskStatus::COMPLETED->value)
                ->orderBy('id')
                ->get();
        $overdue = $overdueTasks->count();
        $previousOverdueByStaff = $overdueTasks->countBy('assigned_to');

        $grouped = $tasks->groupBy('assigned_to');
        $staffSummary = User::where('role', UserRole::STAFF)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(function ($user) use ($grouped, $isPast, $previousOverdueByStaff) {
                $assigned = $grouped->get($user->id, collect());
                $total = $assigned->count();
                $completedCount = $assigned->where('status', TaskStatus::COMPLETED)->count();
                $overdueCount = $isPast
                    ? $assigned->where('status', '!=', TaskStatus::COMPLETED)->count()
                    : (int) ($previousOverdueByStaff[$user->id] ?? 0);

                return [
                    'id'               => $user->id,
                    'name'             => $user->name,
                    'total'            => $total,
                    'completed'        => $completedCount,
                    'in_progress'      => $assigned->where('status', TaskStatus::IN_PROGRESS)->count(),
                    'overdue'          => $overdueCount,
                    'performance_rate' => $total > 0 ? round(($completedCount / $total) * 100) : 0,
                ];
            })
            ->values();

        return response()->json([
            'success' => true,
            'data'    => [
                'date'          => $date,
                'total_tasks'   => $tasks->count(),
                'completed'     => $completed,
                'in_progress'   => $inProgress,
                'not_started'   => $notStarted,
                'overdue'       => $overdue,
                'today_tasks'   => $tasks->values(),
                'overdue_tasks' => $overdueTasks->values(),
                'staff_summary' => $staffSummary,
            ],
        ]);
    }

    public function report(Request $request)
    {
        $request->validate([
            'date_from' => 'nullable|date',
            'date_to'   => 'nullable|date',
        ]);

        if ($request->filled('date_from') && $request->filled('date_to') && $request->date_to < $request->date_from) {
            return response()->json([
                'message' => 'To Date must be on or after From Date.',
            ], 422);
        }

        $taskQuery = Task::query()->whereNotNull('assigned_to');
        if ($request->filled('date_from')) {
            $taskQuery->whereDate('due_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $taskQuery->whereDate('due_date', '<=', $request->date_to);
        }

        $grouped = $taskQuery
            ->orderBy('due_date')
            ->orderBy('id')
            ->get()
            ->groupBy('assigned_to');

        $staffSummary = User::where('role', UserRole::STAFF)
            ->orderBy('name')
            ->get(['id', 'name', 'position'])
            ->map(function ($user) use ($grouped) {
                $tasks = $grouped->get($user->id, collect());
                $assigned = $tasks->count();
                $completedTasks = $tasks->where('status', TaskStatus::COMPLETED);
                $completedCount = $completedTasks->count();
                $lateCount = $completedTasks->filter(fn ($task) => $this->completedLate($task))->count();
                $overdueCount = $tasks->filter(fn ($task) => $this->isOpenAndOverdue($task))->count();
                $onTime = $completedCount - $lateCount;

                return [
                    'id'          => $user->id,
                    'name'        => $user->name,
                    'position'    => $user->position,
                    'assigned'    => $assigned,
                    'not_started' => $tasks->where('status', TaskStatus::NOT_STARTED)->count(),
                    'in_progress' => $tasks->where('status', TaskStatus::IN_PROGRESS)->count(),
                    'completed'   => $completedCount,
                    'on_time'     => $onTime,
                    'late'        => $lateCount,
                    'overdue'     => $overdueCount,
                    'rate'        => $assigned > 0 ? round(($completedCount / $assigned) * 100) : 0,
                    'tasks'       => $tasks->map(fn ($task) => [
                        'id'           => $task->id,
                        'title'        => $task->title,
                        'status'       => $task->status?->label() ?? 'Not Started',
                        'priority'     => $task->priority?->label() ?? '',
                        'due_date'     => $task->due_date?->toDateString(),
                        'completed_at' => $task->completed_at?->format('Y-m-d H:i'),
                        'result'       => $this->taskResult($task),
                    ])->values(),
                ];
            })
            ->values();

        return response()->json([
            'success' => true,
            'data'    => $staffSummary,
        ]);
    }

    private function completedLate(Task $task): bool
    {
        return $task->status === TaskStatus::COMPLETED
            && $task->completed_at
            && $task->due_date
            && $task->completed_at->toDateString() > $task->due_date->toDateString();
    }

    private function isOpenAndOverdue(Task $task): bool
    {
        return $task->status !== TaskStatus::COMPLETED
            && $task->due_date
            && $task->due_date->toDateString() < today()->toDateString();
    }

    private function taskResult(Task $task): string
    {
        if ($task->status === TaskStatus::COMPLETED) {
            return $this->completedLate($task) ? 'Late' : 'On time';
        }
        if ($this->isOpenAndOverdue($task)) {
            return 'Overdue';
        }
        if ($task->status === TaskStatus::IN_PROGRESS) {
            return 'In progress';
        }

        return 'Not started';
    }
}
