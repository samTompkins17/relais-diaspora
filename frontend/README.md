# Frontend — Relais Diaspora

Interface mobile-first React, TypeScript et Vite pour Relais Diaspora. Le parcours d'accès reprend les écrans de connexion, de création de compte et de vérification OTP de la maquette. Les données et actions restent locales au navigateur et ne déclenchent pas de requêtes métier. Le contrat backend cible est décrit dans [../docs/openapi.yaml](../docs/openapi.yaml) ; il ne garantit pas que toutes les routes y soient déjà implémentées.

## Prérequis et lancement

- Node.js 24 (version employée par la CI et l'image Docker).
- npm, inclus avec Node.js.

Depuis la racine du dépôt :

```powershell
Set-Location frontend
npm ci
npm run dev
```

Ouvrez l'adresse affichée par Vite, normalement `http://localhost:5173`.

## Commandes disponibles

À exécuter depuis `frontend/` :

| Commande | Fonction |
|---|---|
| `npm run dev` | Démarre Vite en mode développement |
| `npm run lint` | Vérifie les fichiers avec ESLint |
| `npm run typecheck` | Exécute `tsc --noEmit` |
| `npm test` | Lance Vitest en mode interactif |
| `npm run test:run` | Exécute Vitest une fois |
| `npm run build` | Construit les fichiers de production dans `dist/` |
| `npm run preview` | Sert localement le build pour inspection |
| `npm run check` | Enchaîne lint, typecheck, tests et build |

## Écrans et données de démonstration

L'écran d'accès présente une connexion sur fond illustré, un formulaire de création de compte Client/Intervenant et les états de confirmation OTP (saisie, erreur, expiration et blocage temporaire). En démo, `123456` valide le code ou le bouton « Continuer sans code (démo) » ouvre directement l'espace choisi. Le sélecteur « Accéder aux espaces de démonstration » permet aussi de prévisualiser les quatre rôles. Ces parcours viennent du cahier des charges et ne sont pas tous représentés par la maquette d'accès. Ils couvrent notamment les demandes, les offres, la messagerie, le suivi, les preuves, le paiement simulé et les litiges. Les emplacements destinés aux photos et aux pièces justificatives sont volontairement laissés vides.

Le sélecteur d'espace sert à prévisualiser les rôles et n'est pas une authentification. Les actions affichent un retour local seulement : elles ne créent pas de vraies missions, n'envoient pas de messages, ne valident pas de comptes et n'effectuent aucun paiement. Les montants, profils et activités affichés sont des exemples.

## Organisation utile

```text
frontend/
├── index.html
├── vite.config.js              # Vite, Tailwind et génération PWA
└── src/
    ├── app-model.ts            # Rôles, écrans et navigation
    ├── main.tsx                # Point d'entrée React
    ├── App.tsx                 # Orchestration des parcours et états partagés
    ├── App.css                 # Styles de l'interface
    ├── index.css               # Styles globaux
    ├── api/
    │   ├── client.ts           # Instance HTTP et configuration du jeton
    │   ├── requests.ts         # Accès typés aux demandes et offres
    │   └── types.ts            # Types alignés sur le contrat OpenAPI
    ├── components/ui.tsx       # Boutons, cartes, champs et navigation
    ├── lib/contact-filter.ts   # Masquage local des coordonnées dans le chat
    ├── pages/                  # Accueil, connexion et écrans par rôle
    └── tests/                  # Tests Vitest
```

## Préparer l'intégration Laravel

Le client Axios utilise `/api/v1` par défaut, compatible avec le routage local par proxy/Nginx. Si le backend est servi sur une autre origine, définissez `VITE_API_BASE_URL` (par exemple `http://localhost:8000/api/v1`) dans l'environnement Vite et configurez CORS côté backend. Les variables `VITE_*` sont publiques dans le bundle : n'y placez jamais de secret.

Les fonctions `listRequests`, `createRequest`, `listOffers` et `createOffer` dans `src/api/requests.ts` suivent les chemins et schémas correspondants de `docs/openapi.yaml`. `setApiAccessToken` configure le jeton Bearer en mémoire; la stratégie d'authentification et son cycle de vie devront être raccordés au parcours login/OTP du backend. Le client ne masque pas les erreurs HTTP.

Avant de connecter un écran :

1. Vérifiez la route exacte dans OpenAPI **et** sa disponibilité réelle dans Laravel.
2. Remplacez les données/actions de démonstration de l'écran par les fonctions API et gérez explicitement chargement, erreur, validation et états vides.
3. Gardez les adresses de logement masquées avant sélection d'une offre et ne révélez pas de coordonnées personnelles dans la messagerie.
4. Respectez les états de mission, la confirmation avant clôture et les règles de paiement du backend. Toute fonctionnalité de paiement affichée ici est uniquement illustrative.
5. Ajoutez des tests ciblés pour le comportement connecté à l'API.

## PWA et Docker

Vite génère le manifeste et le service worker via `vite-plugin-pwa` (mise à jour automatique). Testez le build de production dans le navigateur pour valider l'installation et le comportement hors ligne. Depuis la racine, `docker compose up --build` construit l'image frontend et la sert via Nginx; consultez le [README global](../README.md) pour le lancement complet.

## Avant de soumettre une modification

Depuis `frontend/` :

```powershell
npm run check
```
