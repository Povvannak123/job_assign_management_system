<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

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
        $file = self::toBrowserImage($file);
        $safe = preg_replace('/[^A-Za-z0-9._-]/', '_', $file->getClientOriginalName()) ?: 'photo.jpg';
        $path = $file->storeAs('task-proofs', time().'_'.$safe, 'public');

        return [
            'photo_proof' => $path ?: null,
            'photo_token' => Str::random(40),
            'photo_mime' => $file->getMimeType() ?: 'image/jpeg',
            'photo_blob' => base64_encode(file_get_contents($file->getRealPath())),
        ];
    }

    /**
     * Chrome and Edge cannot draw an iPhone HEIC photo, so those uploads
     * are saved as JPEG. Other files must already be a JPG, PNG, or WebP.
     */
    private static function toBrowserImage(UploadedFile $file): UploadedFile
    {
        $name = $file->getClientOriginalName() ?: 'photo';
        $mime = strtolower((string) $file->getMimeType());
        $isHeic = str_contains($mime, 'heic')
            || str_contains($mime, 'heif')
            || (bool) preg_match('/\.hei[cf]$/i', $name);

        if (!$isHeic) {
            if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                throw ValidationException::withMessages([
                    'photo_proof' => 'Use a JPG, PNG, or iPhone photo under 5MB.',
                ]);
            }

            return $file;
        }

        $source = $file->getRealPath();
        if (!$source || !is_file($source)) {
            throw ValidationException::withMessages([
                'photo_proof' => 'The photo could not be read. Please try again.',
            ]);
        }

        $jpg = sys_get_temp_dir().DIRECTORY_SEPARATOR.'proof-'.Str::random(12).'.jpg';
        $command = 'heif-convert -q 85 '.escapeshellarg($source).' '.escapeshellarg($jpg);
        exec($command.' 2>&1', $output, $code);

        if ($code !== 0 || !is_file($jpg) || filesize($jpg) === 0) {
            @unlink($jpg);
            throw ValidationException::withMessages([
                'photo_proof' => 'This iPhone photo could not be opened. Please send a JPG or PNG.',
            ]);
        }

        $jpgName = preg_replace('/\.hei[cf]$/i', '', $name) ?: 'photo';

        return new UploadedFile($jpg, $jpgName.'.jpg', 'image/jpeg', UPLOAD_ERR_OK, true);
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
