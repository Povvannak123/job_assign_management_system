<?php

namespace App\Http\Controllers;

use App\Enums\TaskStatus;
use App\Enums\UserRole;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;

class PerformanceController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'period' => 'nullable|in:day,month,year',
            'date'   => 'nullable|date_format:Y-m-d',
            'year'   => 'nullable|integer|min:2020|max:2099',
            'month'  => 'nullable|integer|min:1|max:12',
        ]);

        $period = $request->input('period', 'month');
        $year   = $request->integer('year', now()->year);
        $month  = $request->integer('month', now()->month);
        $date   = $request->input('date', now()->toDateString());

        if ($period === 'day') {
            $start = Carbon::parse($date)->startOfDay();
            $end = $start->copy()->endOfDay();
            $label = $start->format('l, j F Y');
            $buckets = 7;
        } elseif ($period === 'year') {
            $start = Carbon::create($year, 1, 1)->startOfYear();
            $end = $start->copy()->endOfYear();
            $label = (string) $year;
            $buckets = 4;
        } else {
            $start = Carbon::create($year, $month, 1)->startOfMonth();
            $end = $start->copy()->endOfMonth();
            $label = $start->format('F Y');
            $buckets = 6;
        }

        $windows = [];
        for ($i = $buckets - 1; $i >= 0; $i--) {
            if ($period === 'day') {
                $bucketStart = $start->copy()->subDays($i)->startOfDay();
                $bucketEnd = $bucketStart->copy()->endOfDay();
                $bucketLabel = $bucketStart->format('j M');
            } elseif ($period === 'year') {
                $bucketStart = $start->copy()->subYears($i)->startOfYear();
                $bucketEnd = $bucketStart->copy()->endOfYear();
                $bucketLabel = $bucketStart->format('Y');
            } else {
                $bucketStart = $start->copy()->subMonths($i)->startOfMonth();
                $bucketEnd = $bucketStart->copy()->endOfMonth();
                $bucketLabel = $bucketStart->format('M Y');
            }
            $windows[] = [$bucketStart, $bucketEnd, $bucketLabel];
        }

        $prevStart = $period === 'day'
            ? $start->copy()->subDay()->startOfDay()
            : ($period === 'year' ? $start->copy()->subYear()->startOfYear() : $start->copy()->subMonth()->startOfMonth());
        $prevEnd = $period === 'day'
            ? $prevStart->copy()->endOfDay()
            : ($period === 'year' ? $prevStart->copy()->endOfYear() : $prevStart->copy()->endOfMonth());

        $rangeStart = $windows[0][0]->lt($prevStart) ? $windows[0][0] : $prevStart;

        $staff = User::where('role', UserRole::STAFF)
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $tasks = Task::whereIn('assigned_to', $staff->pluck('id'))
            ->where(function ($query) use ($rangeStart, $end) {
                $query->whereBetween('due_date', [$rangeStart->toDateString(), $end->toDateString()])
                    ->orWhereBetween('created_at', [$rangeStart, $end]);
            })
            ->get()
            ->groupBy('assigned_to');

        $inWindow = function ($task, Carbon $from, Carbon $to) {
            $due = $task->due_date;
            $created = $task->created_at;
            $dueIn = $due && $due->between($from->copy()->startOfDay(), $to->copy()->endOfDay());
            $createdIn = $created && $created->between($from, $to);

            return $dueIn || $createdIn;
        };

        $summarize = function ($rows) {
            $total = $rows->count();
            $completed = $rows->where('status', TaskStatus::COMPLETED)->count();
            $late = $rows->filter(function ($task) {
                return $task->status === TaskStatus::COMPLETED
                    && $task->completed_at
                    && $task->due_date
                    && $task->completed_at->copy()->startOfDay()->gt($task->due_date->copy()->endOfDay());
            })->count();
            $overdue = $rows->filter(fn ($task) => $task->is_overdue)->count();

            return [
                'total' => $total,
                'completed' => $completed,
                'late' => $late,
                'overdue' => $overdue,
                'rate' => $total > 0 ? (int) round(($completed / $total) * 100) : 0,
            ];
        };

        $scorecards = $staff->map(function ($user) use ($tasks, $inWindow, $summarize, $start, $end, $prevStart, $prevEnd) {
            $own = $tasks->get($user->id, collect());
            $currentRows = $own->filter(fn ($task) => $inWindow($task, $start, $end));
            $current = $summarize($currentRows);
            $previous = $summarize($own->filter(fn ($task) => $inWindow($task, $prevStart, $prevEnd)));
            $trend = ($current['total'] > 0 || $previous['total'] > 0)
                ? $current['rate'] - $previous['rate']
                : null;

            return [
                'id' => $user->id,
                'name' => $user->name,
                'position' => $user->position,
                'store_name' => $user->store_name,
                'avatar_url' => $user->avatar_url,
                'total' => $current['total'],
                'completed' => $current['completed'],
                'late' => $current['late'],
                'overdue' => $current['overdue'],
                'pending' => $currentRows->filter(fn ($task) => $task->status !== TaskStatus::COMPLETED && !$task->is_overdue)->count(),
                'previous_total' => $previous['total'],
                'previous_completed' => $previous['completed'],
                'previous_late' => $previous['late'],
                'rate' => $current['rate'],
                'trend' => $trend,
                'tasks' => $currentRows
                    ->sortBy(fn ($task) => sprintf('%s-%05d', $task->due_date?->toDateString() ?? '9999-99-99', $task->id))
                    ->values()
                    ->map(fn ($task) => [
                        'title' => $task->title,
                        'status' => $task->status?->label() ?? 'Not Started',
                        'priority' => $task->priority?->label() ?? '',
                        'due_date' => $task->due_date?->toDateString(),
                        'completed_at' => $task->completed_at?->format('Y-m-d H:i'),
                        'result' => $this->taskResult($task),
                    ]),
            ];
        })->values();

        $monthlyTrends = collect($windows)->map(function ($window) use ($staff, $tasks, $inWindow, $summarize) {
            [$from, $to, $bucketLabel] = $window;

            $staffRates = $staff->map(function ($user) use ($tasks, $inWindow, $summarize, $from, $to) {
                $summary = $summarize(
                    $tasks->get($user->id, collect())->filter(fn ($task) => $inWindow($task, $from, $to))
                );

                return [
                    'id' => $user->id,
                    'rate' => $summary['total'] > 0 ? $summary['rate'] : null,
                    'total' => $summary['total'],
                    'completed' => $summary['completed'],
                ];
            })->keyBy('id');

            return [
                'label' => $bucketLabel,
                'month' => $from->month,
                'year' => $from->year,
                'staff' => $staffRates,
            ];
        })->values();

        return response()->json([
            'success' => true,
            'data' => [
                'period' => $label,
                'range' => $period,
                'date' => $period === 'day' ? $start->toDateString() : null,
                'year' => $start->year,
                'month' => $start->month,
                'scorecards' => $scorecards,
                'monthly_trends' => $monthlyTrends,
                'staff_list' => $staff->map(fn ($user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'avatar_url' => $user->avatar_url,
                ]),
            ],
        ]);
    }

    private function taskResult(Task $task): string
    {
        if ($task->status === TaskStatus::COMPLETED) {
            $late = $task->completed_at
                && $task->due_date
                && $task->completed_at->copy()->startOfDay()->gt($task->due_date->copy()->endOfDay());

            return $late ? 'Late' : 'On time';
        }
        if ($task->is_overdue) {
            return 'Overdue';
        }
        if ($task->status === TaskStatus::IN_PROGRESS) {
            return 'In progress';
        }

        return 'Not started';
    }
}
