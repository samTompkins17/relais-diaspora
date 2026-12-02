# Frontend — Relais Diaspora

Ce dossier contient l'interface web React construite avec Vite. Ce guide décrit l'état réellement présent dans le dépôt, les commandes disponibles et la façon de préparer les prochaines intégrations.

> [!IMPORTANT]
> Le frontend est actuellement le projet de démarrage Vite/React : `src/App.jsx` affiche encore la page « Get started » avec le compteur d'exemple. Il n'y a pas encore de parcours Relais Diaspora, d'appel à l'API Laravel, de manifeste PWA ni de service worker dans `frontend/`. Le contrat métier prévu se trouve dans [../docs/openapi.yaml](../docs/openapi.yaml), mais toutes ses routes ne sont pas encore implémentées côté backend.

## Prérequis

- Node.js 24 (version employée par la CI et l'image Docker).
- npm, inclus avec Node.js.

Vérifiez les versions :

```powershell
node --version
npm --version
```

## Installation et serveur de développement

Depuis la racine du dépôt :

```powershell
Set-Location frontend
npm ci
npm run dev
```

Ouvrez l'adresse affichée par Vite, normalement `http://localhost:5173`. Le serveur recharge les changements via HMR. Après modification de `package-lock.json`, relancez `npm ci` pour installer les versions verrouillées.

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

La CI exécute séparément lint, typecheck, tests et build. `npm run check` est un raccourci pratique pour reproduire l'ensemble de ces vérifications localement.

## Organisation

```text
frontend/
├── index.html             # Document HTML racine
├── package.json           # Dépendances et scripts npm
├── package-lock.json      # Versions npm verrouillées
├── vite.config.js         # Configuration Vite et plugin React
├── tsconfig.json          # Configuration TypeScript
├── eslint.config.js       # Règles ESLint
├── vitest.config.ts       # Configuration de Vitest
├── public/                # Ressources servies sans transformation par Vite
└── src/
    ├── main.jsx           # Monte l'application React
    ├── App.jsx            # Écran de démarrage actuel
    ├── App.css             # Styles de l'écran d'exemple
    ├── index.css           # Styles globaux
    ├── assets/             # Images et SVG importés par le code
    └── tests/              # Tests Vitest
```

Le code applicatif observé est en `.jsx`; l'outillage TypeScript est configuré pour la vérification du projet. Respectez les conventions du code existant et vérifiez `npm run typecheck` si vous ajoutez ou modifiez des fichiers TypeScript.

## Connexion au backend

Le projet n'a actuellement ni client HTTP métier ni proxy API configuré dans `vite.config.js`. Les variables de build `VITE_API_URL`, Reverb et LiveKit sont déclarées pour l'image Docker, mais aucun code frontend actuel ne les consomme.

Pour le développement de l'interface seule, aucune configuration API n'est nécessaire. Pour brancher Laravel en serveur séparé :

1. Vérifiez la route existante et son comportement dans `backend/routes/api.php`.
2. Comparez-la au contrat cible [../docs/openapi.yaml](../docs/openapi.yaml); ne supposez pas que toutes les routes décrites sont déjà disponibles.
3. Configurez explicitement le proxy Vite ou CORS avant d'appeler une origine différente.
4. Gérez les erreurs et états de chargement dans l'interface, et ajoutez des tests pour le comportement introduit.

La pile Docker sert le frontend et achemine `/api` depuis Nginx vers Laravel. Cela ne rend pas les routes prévues par le contrat fonctionnelles si elles n'ont pas encore été codées.

## Contrat fonctionnel prévu

OpenAPI décrit notamment l'authentification, les fichiers, les demandes, les offres, les missions, les avis, les paiements, les litiges, les messages et les appels. Pour afficher les avis d'un intervenant, le contrat prévoit `GET /api/v1/intervenants/{id}/reviews` avec une liste paginée, le pseudonyme public de l'auteur, les notes/commentaires et un résumé (moyenne et nombre d'avis). La création est prévue par `POST /api/v1/missions/{id}/reviews`; l'intervenant évalué est déduit de l'offre liée à la mission.

Ces opérations sont décrites dans le contrat cible, mais ne sont pas encore implémentées côté backend ni intégrées dans l'interface. Avant de coder une intégration, consultez le schéma de la route exacte et vérifiez son implémentation backend.

Les exigences de conception à conserver lors de l'implémentation comprennent :

- Ne pas afficher les coordonnées personnelles d'autres utilisateurs; utiliser le pseudonyme prévu.
- Traiter explicitement les champs pouvant être absents ou masqués, comme une adresse avant acceptation d'une offre.
- Représenter les montants en XOF selon les schémas de l'API (entiers lorsque le contrat le demande).
- Envoyer les messages par l'API prévue afin que les contrôles métier côté serveur puissent s'appliquer.
- Pour un paiement, respecter l'idempotence et le parcours de vérification décrits par le contrat; ne jamais simuler une confirmation côté interface.

Ces règles décrivent les exigences de conception; elles ne signifient pas que les écrans ou intégrations existent déjà.

## PWA et Docker

Le dépôt décrit une cible PWA et la configuration Nginx réserve des chemins pour un manifeste et un service worker. Cependant, `frontend/` ne contient actuellement pas de manifeste, de service worker ni de plugin PWA configuré. Ne considérez donc pas le build actuel comme installable/hors-ligne sans implémenter et tester ces éléments.

Depuis la racine, `docker compose up --build` construit l'image frontend et la sert via Nginx (avec WAF). Consultez le [README global](../README.md) pour les ports et les instructions de lancement complet.

## Avant de soumettre une modification

Depuis `frontend/` :

```powershell
npm run check
```

Ajoutez des tests ciblés aux comportements nouveaux ou corrigés. N'ajoutez pas de secrets dans le code ou les variables `VITE_*` : ces variables sont intégrées au bundle navigateur et ne peuvent pas servir à protéger une clé confidentielle.
