<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class TaskComment extends Model
{
    use HasFactory;

    protected $fillable = [
        'task_id',
        'user_id',
        'comment',
        'photo_proof',
        'photo_token',
        'photo_mime',
        'photo_blob',
    ];

    protected $hidden = [
        'photo_blob',
        'photo_mime',
    ];

    /**
     * A path the browser can load from the API host.
     * Photo bytes live in the database, so a Railway redeploy does not delete them.
     */
    public function getPhotoProofAttribute(?string $value): ?string
    {
        if ($this->photo_token) {
            return '/api/v1/proofs/'.$this->photo_token;
        }

        if (!$value) {
            return null;
        }

        if (str_starts_with($value, '/storage/') || str_starts_with($value, '/api/')) {
            return $value;
        }

        if (str_starts_with($value, 'http://') || str_starts_with($value, 'https://')) {
            return parse_url($value, PHP_URL_PATH) ?: $value;
        }

        return '/storage/'.ltrim($value, '/');
    }

    public static function attributesFromUpload(UploadedFile $file): array
    {
        $safe = preg_replace('/[^A-Za-z0-9._-]/', '_', $file->getClientOriginalName()) ?: 'photo.jpg';
        $path = $file->storeAs('task-proofs', time().'_'.$safe, 'public');

        return [
            'photo_proof' => $path ?: null,
            'photo_token' => Str::random(40),
            'photo_mime' => $file->getMimeType() ?: 'image/jpeg',
            'photo_blob' => base64_encode(file_get_contents($file->getRealPath())),
        ];
    }

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
