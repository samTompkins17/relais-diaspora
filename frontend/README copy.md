# Relais Diaspora — PWA (React 19 · TypeScript · Vite · Tailwind)

Front-end construit d'après les maquettes Figma, branché sur le contrat `openapi.yaml` v1.2.0.

## Lancer
```bash
cp .env.example .env
npm install
VITE_USE_MOCK=true npm run dev     # démo sans back-end (serveur simulé en mémoire)
npm run dev                        # contre l'API (proxy /api -> VITE_API_PROXY)
npm test && npm run build
```
Mode démo — mot de passe `demo1234`, code OTP `482915`, code de remise `482913` :
`ama@exemple.com` (client) · `koffi@exemple.com` (intervenant) · `responsable@exemple.com` · `admin@exemple.com`
(`mawuli@exemple.com` : intervenant en attente de validation).
Les mêmes quatre comptes sont disponibles avec l’API réelle (`VITE_USE_MOCK=false`) après le démarrage de Docker en local, avec le mot de passe commun `demo1234` et l’OTP `482915`.

## Écrans (numérotation Figma)
Auth : connexion, 39 création de compte, 51–55 OTP · Client : 2 accueil, 27 mes demandes, 5/24/25/26 formulaires, 6 récapitulatif, 3/38 offres,
59 profil intervenant, 41 code de remise, 7 paiement, 37 échec, 4 suivi, 40/46 réception, 16 litige, 45 litige en cours, 42 versement, 17 reçu, 18 avis ·
Chat : 28 messages, 57 confidentialité, 8 chat, 23 appel · Intervenant : 13, 31/44, 9, 48, 30, 43, 11/47, 49, 50 ·
Responsable : 19, 32, 14, 33, 20, 34, 12 · Admin : 21, 35, 22, 36 · 29 profil, 58 notifications, 56 hors connexion.

## Points d'attention
- API : les appels utilisent `/api/v1`; en développement, Vite relaie vers `http://127.0.0.1:8000` par défaut. `VITE_API_PROXY` change la cible du proxy et `VITE_API_URL` change le préfixe appelé.
- Aucun contact n'est affiché ; le chat passe par `POST /missions/{id}/messages` (jamais en WebSocket brut, cf. limite du WAF).
- Paiement : clé `Idempotency-Key` conservée par mission ; le suivi interroge `GET /payments/{id}` jusqu'à `sequestre`/`echec`.
- PWA : `vite-plugin-pwa`, cache des missions en IndexedDB (TanStack persist) + Workbox NetworkFirst.
- Appel : `livekit-client` ; micro = HTTPS ou localhost.
- Docker : `docker build -t relais-web .` (Nginx non-root, port 8080) à placer derrière votre WAF.

## Écarts connus avec le contrat d'API
- Pas d'endpoint « mes offres » : l'écran 30 recoupe `GET /requests`, `/requests/{id}/offers` et `/missions`.
- `GET /auth/me` ne renvoie pas le profil intervenant : le motif de rejet est lu depuis la réponse de dépôt de pièce (cache local).
- Les alertes Laravel exposent la source, le score, les règles de détection et le pseudonyme, mais jamais le contenu du message.
- Web Push (F15) : permission et préférences locales seulement (pas d'endpoint d'abonnement/VAPID dans l'OpenAPI).
- Temps réel : sondage (4 s) en attendant les événements Reverb/Echo.
