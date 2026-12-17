<?php

namespace App\Application\Identity;

use App\Domain\Identity\UserStatus;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

// Logique contenant toute la logique d'authentification de l'application, y compris l'enregistrement, la connexion et la vérification du code OTP. Il interagit avec le modèle User pour gérer les utilisateurs et utilise Redis pour stocker temporairement les informations liées aux codes OTP.
final class AuthService
{
    private const OTP_TTL = 300; // Durée de vie du code OTP en secondes (5 minutes)

    private const OTP_LENGTH = 6; // Longueur du code OTP

    private const OTP_MAX_ATTEMPTS = 3; // Nombre maximum de tentatives pour vérifier le code OTP

    private const OTP_RESEND_COOLDOWN = 30;

    public function register(array $userData): array
    {
        $user = User::create([
            'pseudonyme' => $userData['pseudonym'],
            'email' => $userData['email'],
            'telephone' => $userData['phone'],
            'mot_de_passe_hash' => $userData['password'],
            'role' => $userData['role'],
            'statut' => $userData['role'] === 'intervenant' ? 'en_attente' : 'actif',
            'consentement_at' => now(),
        ]);

        // Ne pas émettre de jeton à l'inscription - l'utilisateur doit se connecter avec OTP
        // pour vérifier son email/téléphone
        return [$user, null];
    }

    public function startLogin(string $email, string $password): array
    {
        $user = User::where('email', $email)->first();
        if (! $user || ! Hash::check($password, $user->mot_de_passe_hash) || $user->statut === UserStatus::Suspendu) {
            abort(401, 'Identifiants invalides');
        }

        $code = $this->generateOtpCode();
        $challengeId = (string) Str::uuid();
        $key = "otp:login:{$challengeId}";

        Redis::hmset($key, [
            'user_id' => $user->id,
            'code_hash' => hash_hmac('sha256', $code, config('app.key')),
            'attempts' => 0,
        ]);
        Redis::expire($key, self::OTP_TTL);
        Redis::set("otp:login:resend:{$challengeId}", 1, 'EX', self::OTP_RESEND_COOLDOWN);

        Log::info("OTP de connexion généré pour l'utilisateur {$user->id}");

        $response = [
            'challenge_id' => $challengeId,
            'expires_at' => now()->addSeconds(self::OTP_TTL)->toIso8601String(),
        ];
        // Le code n'est exposé dans la réponse qu'en environnement local.
        if (app()->environment('local')) {
            $response['otp_code'] = $code;
        }

        return $response;
    }

    public function resendLoginOtp(string $challengeId): array
    {
        $key = "otp:login:{$challengeId}";
        $data = Redis::hgetall($key);

        if (! $data) {
            abort(401, 'Code expiré ou invalide.');
        }

        if (! Redis::set("otp:login:resend:{$challengeId}", 1, 'EX', self::OTP_RESEND_COOLDOWN, 'NX')) {
            abort(429, 'Veuillez patienter avant de demander un nouveau code.');
        }

        $code = $this->generateOtpCode();
        Redis::hmset($key, [
            'code_hash' => hash_hmac('sha256', $code, config('app.key')),
            'attempts' => 0,
        ]);
        Redis::expire($key, self::OTP_TTL);

        Log::info("OTP de connexion renvoyé pour l'utilisateur {$data['user_id']}");

        $response = [
            'challenge_id' => $challengeId,
            'expires_at' => now()->addSeconds(self::OTP_TTL)->toIso8601String(),
        ];
        // Le code n'est exposé dans la réponse qu'en environnement local.
        if (app()->environment('local')) {
            $response['otp_code'] = $code;
        }

        return $response;
    }

    public function verifyLoginOtp(string $challengeId, string $otpCode): array
    {
        $key = "otp:login:{$challengeId}";
        $data = Redis::hgetall($key);

        if (! $data) {
            abort(401, 'Code expiré ou invalide.');
        }

        if (Redis::hincrby($key, 'attempts', 1) > self::OTP_MAX_ATTEMPTS) {
            Redis::del($key);
            Redis::del("otp:login:resend:{$challengeId}");
            abort(429, 'Trop de tentatives.');
        }

        $given = hash_hmac('sha256', $otpCode, config('app.key'));
        if (! hash_equals($data['code_hash'], $given)) {
            abort(401, 'Code expiré ou invalide.');
        }

        Redis::del($key);
        Redis::del("otp:login:resend:{$challengeId}");
        $user = User::findOrFail($data['user_id']);

        return [$user, $user->createToken('web')->plainTextToken];
    }

    private function generateOtpCode(): string
    {
        if (app()->environment('testing')) {
            return '123456';
        }
        return (string) random_int(100000, 999999);
    }
}
