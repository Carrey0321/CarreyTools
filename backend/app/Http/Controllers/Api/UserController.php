<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Get user stats.
     */
    public function stats(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $user = User::findOrFail($request->input('user_id'));

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'nickname' => $user->nickname,
                'avatar' => $user->avatar,
                'streak_days' => $user->streak_days,
                'total_records' => $user->total_records,
                'last_record_at' => $user->last_record_at,
            ],
        ]);
    }

    /**
     * Update user profile.
     */
    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'nickname' => 'nullable|string|max:50',
            'avatar' => 'nullable|string|max:255',
        ]);

        $user = User::findOrFail($request->input('user_id'));

        if ($request->has('nickname')) {
            $user->nickname = $request->input('nickname');
        }

        if ($request->has('avatar')) {
            $user->avatar = $request->input('avatar');
        }

        $user->save();

        return response()->json([
            'success' => true,
            'data' => $user,
        ]);
    }
}
