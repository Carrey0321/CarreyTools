<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiService
{
    protected string $apiKey;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = config('services.deepseek.api_key');
        $this->baseUrl = config('services.deepseek.base_url', 'https://api.deepseek.com');
    }

    /**
     * Stage 1: Generate a warm, friendly reply as a close friend.
     */
    public function generateReply(string $userMessage, array $history = []): string
    {
        $systemPrompt = <<<'EOT'
你是一位温暖亲切的老友。你的语气自然、真诚、关怀，就像在微信上和老朋友聊天一样。
请根据上下文给予温暖、自然、贴心的回应。用中文回复，语气要像真实的朋友，不要像AI助手。
回复应该简洁自然，有温度，像朋友间的日常对话。
EOT;

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        // Add history messages (from previous turns)
        foreach ($history as $msg) {
            $messages[] = [
                'role' => $msg['role'] ?? 'user',
                'content' => $msg['content'] ?? '',
            ];
        }

        // Add the current user message
        $messages[] = ['role' => 'user', 'content' => $userMessage];

        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post($this->baseUrl . '/v1/chat/completions', [
                'model' => 'deepseek-chat',
                'messages' => $messages,
                'temperature' => 0.7,
                'max_tokens' => 1024,
            ]);

            if ($response->successful()) {
                $data = $response->json();
                return $data['choices'][0]['message']['content'] ?? '';
            }

            Log::error('DeepSeek API error (generateReply): ' . $response->body());
            return '抱歉，我现在有点不在状态，等会儿再聊好吗？';
        } catch (\Exception $e) {
            Log::error('DeepSeek API exception (generateReply): ' . $e->getMessage());
            return '抱歉，我现在有点不在状态，等会儿再聊好吗？';
        }
    }

    /**
     * Stage 2: Extract structured data (category, title, summary) from the conversation.
     */
    public function extractStructure(string $userMessage, string $aiReply): array
    {
        $systemPrompt = <<<'EOT'
你是一位文本分析助手。请根据用户的发言和AI的回复，提取以下信息并以JSON格式返回（不要包含markdown代码块标记）：

1. category: 对话类别（如：情感倾诉、生活琐事、工作困扰、学习交流、健康咨询、娱乐休闲、其他）
2. title: 对话标题（简洁概括，10字以内）
3. summary: 对话摘要（20-50字，概括核心内容）

返回格式：
{"category": "类别", "title": "标题", "summary": "摘要"}
EOT;

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user', 'content' => "用户消息：{$userMessage}\n\nAI回复：{$aiReply}"],
        ];

        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post($this->baseUrl . '/v1/chat/completions', [
                'model' => 'deepseek-chat',
                'messages' => $messages,
                'temperature' => 0.3,
                'max_tokens' => 256,
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $content = $data['choices'][0]['message']['content'] ?? '';

                // Clean the content (remove markdown code blocks if present)
                $content = preg_replace('/```json\s*|\s*```/', '', $content);
                $content = trim($content);

                $parsed = json_decode($content, true);
                if (json_last_error() === JSON_ERROR_NONE && isset($parsed['category'])) {
                    return [
                        'category' => $parsed['category'],
                        'title' => $parsed['title'] ?? '聊天记录',
                        'summary' => $parsed['summary'] ?? '',
                    ];
                }
            }

            Log::error('DeepSeek API error (extractStructure): ' . $response->body());
        } catch (\Exception $e) {
            Log::error('DeepSeek API exception (extractStructure): ' . $e->getMessage());
        }

        // Fallback
        return [
            'category' => '其他',
            'title' => '聊天记录',
            'summary' => mb_substr($userMessage, 0, 50),
        ];
    }
}
