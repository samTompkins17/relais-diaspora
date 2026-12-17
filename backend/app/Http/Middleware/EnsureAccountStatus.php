<?php

namespace App\Http\Middleware;

use App\Domain\Identity\UserStatus;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Vérifie que le compte utilisateur est actif avant d'autoriser l'accès aux routes protégées. */
class EnsureAccountStatus
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            abort(401, 'Non authentifié');
        }

        // Seuls les comptes actifs peuvent accéder aux routes métier
        // Les comptes en_attente/rejete sont gérés par le workflow de vérification
        // Les comptes suspendus/restreints sont bloqués
        if ($user->statut !== UserStatus::Actif) {
            abort(403, 'Votre compte n\'est pas actif. Veuillez contacter le support.');
        }

        return $next($request);
    }
}
