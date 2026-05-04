<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\UserController;

Route::get('/user/stats', [UserController::class, 'stats']);
Route::post('/user/update', [UserController::class, 'update']);

Route::post('/conversations', [ConversationController::class, 'store']);
Route::get('/conversations', [ConversationController::class, 'index']);
Route::get('/conversations/{id}', [ConversationController::class, 'show']);
