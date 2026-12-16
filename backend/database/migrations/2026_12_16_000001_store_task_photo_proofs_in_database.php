<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('task_comments', function (Blueprint $table) {
            $table->string('photo_token', 64)->nullable()->unique();
            $table->string('photo_mime', 64)->nullable();
            $table->text('photo_blob')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('task_comments', function (Blueprint $table) {
            $table->dropColumn(['photo_token', 'photo_mime', 'photo_blob']);
        });
    }
};
