<?php

namespace App\Models;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'assigned_to',
        'created_by',
        'status',
        'priority',
        'due_date',
        'completed_at',
    ];

    protected $casts = [
        'status' => TaskStatus::class,
        'priority' => TaskPriority::class,
        'due_date' => 'date',
        'completed_at' => 'datetime',
    ];

    protected $appends = ['is_overdue'];

    public function getIsOverdueAttribute(): bool
    {
        if (!$this->due_date) {
            return false;
        }
        return $this->due_date->isPast()
            && $this->status !== TaskStatus::COMPLETED;
    }

    public function assignedUser()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function comments()
    {
        return $this->hasMany(TaskComment::class, 'task_id')
            ->select([
                'id',
                'task_id',
                'user_id',
                'comment',
                'photo_proof',
                'photo_token',
                'created_at',
                'updated_at',
            ])
            ->orderBy('id');
    }

    /** Daily, weekly, monthly, and quarterly checklist rows. */
    public function isRoutine(): bool
    {
        return (bool) preg_match('/^\[(Daily|Weekly|Monthly|Quarterly)\]/i', (string) $this->title)
            || (bool) preg_match('/\bSOP\s*$/i', (string) $this->description);
    }

    /** A task someone added today, outside the routine checklist. */
    public function wasAddedToday(): bool
    {
        return $this->created_at
            && $this->created_at->isToday()
            && !$this->isRoutine();
    }
}
