<?php

namespace App\Http\Middleware;

use App\Domain\Identity\UserStatus;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Refuse la requête si l’utilisateur authentifié ne possède pas l’un des rôles requis. */
class EnsureRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response {
        $user = $request->user();

        if (!$user || ! in_array($user->role->value, $roles, true)) {
            abort(403, 'Accès interdit');
        }

        // Les comptes suspendus/restreints sont bloqués partout ; les comptes
        // en_attente/rejete doivent conserver l'accès au workflow de vérification
        // (les routes métier restent protégées par le middleware 'active').
        if (in_array($user->role->value, ['client', 'intervenant'], true)
            && in_array($user->statut, [UserStatus::Suspendu, UserStatus::Restreint], true)) {
            abort(403, 'Votre compte n\'est pas actif.');
        }

        return $next($request);
    }
}
