<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Identity\AuthService;
use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\ResendLoginOtpRequest;
use App\Http\Requests\VerifyLoginOtpRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

// Ce fichier recoit la requette http, appelle authService et renvoi la réponse
final class AuthController extends Controller
{
    public function __construct(private AuthService $auth) {}

    public function register(RegisterRequest $r): JsonResponse
    {
        [$user, $token] = $this->auth->register($r->validated());

        $response = ['user' => new UserResource($user)];
        if ($token) {
            $response['token'] = $token;
            $response['token_type'] = 'Bearer';
        }

        return response()->json($response, 201);
    }

    public function login(LoginRequest $r): JsonResponse
    {
        return response()->json($this->auth->startLogin($r->email, $r->password), 202);
    }

    public function resendOtp(ResendLoginOtpRequest $r): JsonResponse
    {
        return response()->json($this->auth->resendLoginOtp($r->challenge_id), 202);
    }

    public function verifyOtp(VerifyLoginOtpRequest $r): JsonResponse
    {
        [$user, $token] = $this->auth->verifyLoginOtp($r->challenge_id, $r->otp_code);

        return response()->json(['user' => new UserResource($user),
            'token' => $token, 'token_type' => 'Bearer']);
    }

    public function logout(Request $r): Response
    {
        $r->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(Request $r): UserResource
    {
        return new UserResource($r->user());
    }
}
