<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('openid')->unique()->nullable()->after('id');
            $table->string('nickname')->nullable()->after('name');
            $table->string('avatar')->nullable()->after('email');
            $table->integer('streak_days')->default(0)->after('avatar');
            $table->integer('total_records')->default(0)->after('streak_days');
            $table->timestamp('last_record_at')->nullable()->after('total_records');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['openid', 'nickname', 'avatar', 'streak_days', 'total_records', 'last_record_at']);
        });
    }
};
