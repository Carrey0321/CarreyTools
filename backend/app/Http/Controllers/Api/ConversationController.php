<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\AiService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ConversationController extends Controller
{
    protected AiService $aiService;

    public function __construct(AiService $aiService)
    {
        $this->aiService = $aiService;
    }

    /**
     * Store a new conversation with a user message.
     * Stage 1: Generate AI reply
     * Stage 2: Extract structure
     * Save conversation and messages
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'message' => 'required|string|max:10000',
        ]);

        $userId = $request->input('user_id');
        $userMessage = $request->input('message');

        try {
            // Stage 1: Generate AI reply
            $aiReply = $this->aiService->generateReply($userMessage);

            // Stage 2: Extract structure
            $structure = $this->aiService->extractStructure($userMessage, $aiReply);

            // Create conversation
            $conversation = Conversation::create([
                'user_id' => $userId,
                'title' => $structure['title'],
                'category' => $structure['category'],
                'summary' => $structure['summary'],
            ]);

            // Save messages
            Message::create([
                'conversation_id' => $conversation->id,
                'role' => 'user',
                'content' => $userMessage,
                'message_type' => 'text',
            ]);

            Message::create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $aiReply,
                'message_type' => 'text',
            ]);

            // Update user stats
            $user = $conversation->user;
            $user->increment('total_records');
            $user->last_record_at = Carbon::now();
            $user->save();

            // Recalculate streak
            $this->calculateStreak($user);

            return response()->json([
                'success' => true,
                'data' => [
                    'conversation' => $conversation->load('messages'),
                    'reply' => $aiReply,
                ],
            ], 201);
        } catch (\Exception $e) {
            Log::error('Conversation store error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => '创建对话失败，请稍后再试',
            ], 500);
        }
    }

    /**
     * Get all conversations for a user.
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $conversations = Conversation::where('user_id', $request->input('user_id'))
            ->orderBy('created_at', 'desc')
            ->with('messages')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $conversations,
        ]);
    }

    /**
     * Get a single conversation with messages.
     */
    public function show(int $id): JsonResponse
    {
        $conversation = Conversation::with('messages')->find($id);

        if (!$conversation) {
            return response()->json([
                'success' => false,
                'message' => '对话不存在',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $conversation,
        ]);
    }

    /**
     * Calculate and update streak days for a user.
     */
    protected function calculateStreak($user): void
    {
        $now = Carbon::now();
        $lastRecord = $user->last_record_at ? Carbon::parse($user->last_record_at) : null;

        if (!$lastRecord) {
            $user->streak_days = 1;
        } elseif ($lastRecord->isToday()) {
            // Already counted today, keep streak
            $user->streak_days = max($user->streak_days, 1);
        } elseif ($lastRecord->isYesterday()) {
            // Consecutive day
            $user->streak_days += 1;
        } else {
            // Streak broken
            $user->streak_days = 1;
        }

        $user->save();
    }
}
