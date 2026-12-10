# Relais Diaspora

Relais Diaspora est un projet de plateforme web destinée à mettre en relation des clients de la diaspora avec des intervenants locaux. La cible fonctionnelle prévoit des demandes de services, des offres, le suivi des missions, une messagerie protégeant les coordonnées personnelles et un paiement simulé.

> [!IMPORTANT]
> Le dépôt ne contient pas encore l'ensemble des fonctionnalités décrites par le cahier des charges. L'API Laravel implémente maintenant l'authentification OpenAPI; les autres opérations métier restent à développer. Le frontend raccorde aussi les demandes et offres, mais les écrans de missions, paiements, messagerie, modération et administration restent des démonstrations. Consultez les README du [frontend](frontend/README.md) et du [backend](backend/README.md).

## Sommaire

- [Structure du dépôt](#structure-du-dépôt)
- [Technologies](#technologies)
- [Démarrage complet avec Docker](#démarrage-complet-avec-docker)
- [Développement séparé](#développement-séparé)
- [Relier l'API, le backend et le frontend](#relier-lapi-le-backend-et-le-frontend)
- [Contrat API et conception](#contrat-api-et-conception)
- [Vérifications et intégration continue](#vérifications-et-intégration-continue)
- [État actuel et principes de contribution](#état-actuel-et-principes-de-contribution)

## Structure du dépôt

```text
.
├── backend/                 # API Laravel, configuration, migrations et tests PHP
├── frontend/                # Application React/Vite et tests Vitest
├── docker/                  # Dockerfiles, configuration Nginx et simulateur
├── docs/                    # Contrat OpenAPI, décisions et conception métier
├── .github/workflows/       # Pipeline CI GitHub Actions
├── docker-compose.yml       # Environnement multi-services local
└── .env.docker.example      # Valeurs d'exemple pour Docker local
```

| Si vous voulez... | Commencez ici |
|---|---|
| Comprendre ou modifier l'interface | [frontend/README.md](frontend/README.md) |
| Comprendre ou modifier l'API Laravel | [backend/README.md](backend/README.md) |
| Vérifier les routes et schémas API prévus | [docs/openapi.yaml](docs/openapi.yaml) |
| Comprendre les choix d'architecture | [docs/adr/](docs/adr/) |
| Explorer les modèles de données et parcours métier | [docs/](docs/) |
| Comprendre l'environnement conteneurisé | [docker-compose.yml](docker-compose.yml) et [docker/](docker/) |

## Technologies

| Partie | Technologies configurées |
|---|---|
| Interface | React 19, TypeScript, Vite 8 |
| API | PHP 8.4, Laravel 13, Sanctum |
| Données | PostgreSQL 18 et Redis 7 dans Docker Compose |
| Temps réel | Laravel Reverb est configuré dans l'environnement Docker |
| Appels audio | LiveKit est prévu dans Docker Compose |
| Protection en périphérie | Nginx et OWASP ModSecurity CRS |
| Tests | Vitest côté frontend; Pest/PHPUnit côté backend |
| CI | GitHub Actions : qualité, tests, détection de secrets et construction/analyse des images |

Les services Reverb, LiveKit, le WAF et le simulateur de paiement apparaissent dans la configuration, mais leur présence dans Docker Compose ne signifie pas que les parcours applicatifs correspondants sont terminés.

## Démarrage complet avec Docker

### Prérequis

- Docker Desktop récent avec Docker Compose v2.
- Les ports locaux `80`, `443` et `7880` disponibles (LiveKit publie aussi des ports média).

Depuis la racine du dépôt :

```powershell
if (-not (Test-Path .env)) {
  Copy-Item .env.docker.example .env
}
docker compose up --build
```

La copie du fichier `.env` est facultative pour un démarrage local simple, car Compose fournit des valeurs de développement par défaut. La condition ci-dessus évite d'écraser un `.env` déjà personnalisé. Le fichier d'exemple permet de régler les paramètres locaux. **Ces valeurs ne sont pas adaptées à la production.**

| Adresse | Utilisation |
|---|---|
| `http://localhost` | Frontend servi par Nginx derrière le WAF |
| `http://localhost/api/v1` | Préfixe API prévu par le contrat; toutes les routes métier ne sont pas encore implémentées |
| `ws://localhost:7880` | Serveur LiveKit en mode développement |

La pile inclut notamment le frontend/Nginx, le backend Laravel, PostgreSQL, Redis, Reverb, un worker de file, LiveKit, le WAF et le simulateur de paiement. Pour arrêter les services sans supprimer les données persistées :

```powershell
docker compose down
```

`docker compose down -v` supprime également les volumes de données PostgreSQL, Redis et stockage local. Ne l'utilisez que si vous voulez réellement effacer ces données.

### Documentation OpenAPI et API mock (optionnel)

Swagger UI et Prism sont désactivés lors du démarrage normal. Pour les démarrer avec la pile Docker :

```powershell
docker compose --profile docs up --build
```

- `http://localhost/docs/` affiche le contrat OpenAPI dans Swagger UI. Sélectionnez le serveur **Mock Prism (via Nginx)** pour envoyer les requêtes vers le mock.
- `http://localhost/mock` est le préfixe du serveur mock. Prism utilise directement les chemins déclarés dans `docs/openapi.yaml` (par exemple `/auth/login`) et n'ajoute pas le préfixe `/api/v1` défini pour l'API Laravel.

Ces services passent par Nginx et le WAF; Prism ne publie pas directement son port sur l'hôte.

## Développement séparé

### Frontend

Le frontend mobile-first utilise l'API cible pour l'inscription, la connexion OTP, les demandes, les offres et l'acceptation d'offre. Les missions, paiements, messagerie, modération et administration restent des écrans de démonstration et ne réalisent aucun paiement réel. Les routes correspondantes ne sont pas encore présentes dans Laravel.

Depuis la racine, installez les dépendances du frontend une fois, puis démarrez Vite :

```powershell
npm --prefix frontend ci
npm run dev
```

`npm run dev`, `npm run build` et `npm run check` à la racine délèguent leurs tâches au frontend. Vite affiche l'adresse locale, normalement `http://localhost:5173`. Vous pouvez aussi exécuter `Set-Location frontend`, puis `npm ci` et `npm run dev`. Les instructions de développement, les tests et la future intégration API sont détaillés dans [frontend/README.md](frontend/README.md).

### Backend

Le backend local requiert PHP 8.4, Composer 2 et une base PostgreSQL configurée. Depuis un autre terminal :

```powershell
Set-Location backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Configurez ensuite la connexion PostgreSQL dans `backend/.env`, puis :

```powershell
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

L'API Laravel est alors normalement disponible sous `http://127.0.0.1:8000/api`. Les routes d'authentification sont disponibles sous `/api/v1/auth`; `GET /api/user` reste également protégé par Sanctum. Les routes de demandes, offres et autres domaines ne sont pas encore toutes implémentées.

En développement séparé, Vite relaie les chemins `/api/*` vers `http://127.0.0.1:8000`; démarrez Laravel à cette adresse avec `php artisan serve`. Ce proxy évite une réponse `404` du serveur frontend, mais ne remplace pas l'implémentation des routes OpenAPI dans Laravel.

## Relier l'API, le backend et le frontend

Le frontend envoie ses requêtes avec le client Axios de `frontend/src/api/client.ts`. Son URL de base est `VITE_API_BASE_URL` si cette variable est définie, sinon `/api/v1`. Le serveur Vite relaie ce préfixe vers Laravel en développement; les fonctions d'accès aux demandes et aux offres se trouvent dans `frontend/src/api/requests.ts`. Seules les routes d'authentification sont actuellement implémentées côté Laravel.

### Avec Docker

Utilisez l'adresse publique du site comme origine unique : le navigateur appelle `http://localhost/api/v1/...`, puis Nginx transmet les requêtes `/api` au service Laravel. Le frontend ne doit pas appeler le nom interne Docker `backend` : ce nom n'est résolu que dans le réseau des conteneurs. Aucun réglage d'URL distinct n'est nécessaire pour le démarrage Docker standard.

### En développement séparé

Vite et Laravel utilisent des origines différentes. Dans le terminal PowerShell du frontend, indiquez l'URL de l'API avant de démarrer Vite :

```powershell
Set-Location frontend
$env:VITE_API_BASE_URL = "http://127.0.0.1:8000/api/v1"
npm run dev
```

Cette variable est intégrée au code livré au navigateur : elle ne doit contenir aucun secret. Les appels directs depuis `http://localhost:5173` nécessitent aussi d'autoriser cette origine dans la configuration CORS du backend. Le dépôt ne fournit pas actuellement de configuration CORS dédiée. Autre possibilité : ajouter un proxy de développement Vite vers Laravel et conserver l'URL relative `/api/v1`.

### Implémenter et connecter une route

1. Vérifiez le chemin, la méthode HTTP, les paramètres, le format JSON et l'authentification dans [docs/openapi.yaml](docs/openapi.yaml).
2. Implémentez la route et son traitement dans Laravel, en respectant le préfixe `/api/v1`, puis ajoutez les validations, autorisations et tests backend nécessaires.
3. Vérifiez la route réellement exposée avec `Set-Location backend; php artisan route:list --path=api`. `backend/routes/api.php` contient les routes d'authentification `/api/v1/auth/*` et `GET /api/user`; les autres routes métier `/api/v1` restent à ajouter.
4. Appelez la route depuis le frontend avec `apiClient` ou une fonction dédiée dans `frontend/src/api/`. Traitez explicitement les états de chargement, d'erreur, de validation et de liste vide.
5. Si la route exige un jeton Bearer, transmettez-le avec `setApiAccessToken(token)` depuis le client API. Le parcours d'authentification reçoit son jeton via les réponses d'inscription ou de validation OTP.
6. Vérifiez le parcours dans le navigateur, puis lancez `npm run check` dans `frontend/` et `composer check` dans `backend/`.

Le chemin déclaré dans OpenAPI décrit la cible, pas une route disponible par défaut. Tant qu'une opération n'est pas ajoutée à Laravel, un appel frontend correspondant peut échouer (par exemple avec une réponse 404) : ne le masquez pas avec des données de démonstration présentées comme provenant du serveur.

## Contrat API et conception

- [OpenAPI](docs/openapi.yaml) décrit l'API cible sous `/api/v1`.
- Les avis prévus sont créés via `POST /missions/{id}/reviews` et consultés par intervenant via `GET /intervenants/{id}/reviews` (liste paginée et résumé des notes). Ces opérations restent dans le contrat cible tant qu'elles ne sont pas implémentées dans Laravel.
- Les [ADR](docs/adr/) consignent les décisions d'architecture, de stockage et d'authentification.
- Les dossiers `docs/mcd/`, `docs/mld/`, `docs/etat/`, `docs/sequences/` et `docs/cas_d_utilisation/` contiennent les modèles et parcours de conception.

Avant d'implémenter une fonctionnalité, vérifiez **à la fois** le contrat et le code Laravel : le contrat décrit les besoins visés, alors que les routes, modèles et migrations présents dans `backend/` définissent ce qui existe réellement. Maintenez ces deux sources cohérentes au fur et à mesure de l'implémentation.

## Vérifications et intégration continue

Depuis `frontend/` :

```powershell
npm run check
```

Cette commande lance lint, vérification TypeScript, tests Vitest et build.

Depuis `backend/` :

```powershell
composer check
```

Cette commande lance Pint en vérification, PHPStan/Larastan et les tests Laravel. Les tests backend sont configurés pour PostgreSQL; utilisez une base de test distincte et configurez-la avant de lancer les tests localement.

La CI (`.github/workflows/ci.yml`) vérifie aussi la configuration Compose, construit les images et analyse les conteneurs. Faites tourner les vérifications propres à la partie modifiée avant de soumettre vos changements.

## État actuel et principes de contribution

- Ne présentez pas une fonctionnalité décrite dans le cahier des charges ou OpenAPI comme implémentée tant qu'elle n'existe pas dans le code.
- Ne stockez aucun secret réel dans le dépôt. Les valeurs d'exemple Docker sont réservées au développement local.
- Pour une nouvelle route, migration ou fonctionnalité, ajoutez des tests adaptés et mettez à jour le contrat ou les guides concernés.
- Préservez la séparation frontend/backend et la structure existante; les README propres à chaque partie indiquent les points d'entrée et conventions observables.
