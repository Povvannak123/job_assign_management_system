<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class TaskCompletedNotification extends Notification
{
    public function __construct(
        public readonly int $taskId,
        public readonly string $taskTitle,
        public readonly string $staffName,
        public readonly ?string $comment,
        public readonly ?string $photoUrl,
    ) {}

    public function via($notifiable): array
    {
        return ['database'];
    }

    public function toArray($notifiable): array
    {
        return [
            'type'       => 'task_completed',
            'task_id'    => $this->taskId,
            'task_title' => $this->taskTitle,
            'staff_name' => $this->staffName,
            'comment'    => $this->comment,
            'photo_url'  => $this->photoUrl,
            'message'    => "{$this->staffName} completed \"{$this->taskTitle}\"",
        ];
    }
}
