# Relais Diaspora

Relais Diaspora est une application web progressive qui met en relation des clients de la diaspora avec des intervenants locaux. Un client publie une demande, reçoit des offres et suit la mission à distance. Un intervenant soumet son dossier, propose ses services et partage les étapes de réalisation. La plateforme fournit aussi une messagerie modérée, des paiements simulés, la gestion des litiges et des espaces de modération/administration.

Le dépôt réunit une PWA React/TypeScript, une API Laravel versionnée, des documentations OpenAPI et métier, ainsi qu’une pile locale Docker Compose avec PostgreSQL, Redis, Reverb, LiveKit, Nginx/WAF et simulateur PSP.

> [!IMPORTANT]
> Les paiements sont simulés et ne déplacent pas de fonds réels. Les valeurs de `.env.docker.example` sont réservées au développement local, ne sont ni des secrets de production ni des identifiants sûrs. Le contrat OpenAPI décrit l’interface attendue; pour connaître les routes réellement chargées, exécutez `php artisan route:list --path=api` depuis `backend/`. Les fonctionnalités temps réel, audio et offline doivent être vérifiées dans l’environnement cible.

## Sommaire

- [Structure du dépôt](#structure-du-dépôt)
- [Architecture](#architecture)
- [Technologies](#technologies)
- [Démarrage complet avec Docker](#démarrage-complet-avec-docker)
- [Développement séparé](#développement-séparé)
- [Configuration frontend et backend](#configuration-frontend-et-backend)
- [Routes et contrat API](#routes-et-contrat-api)
- [Tests et intégration continue](#tests-et-intégration-continue)
- [Sécurité et données locales](#sécurité-et-données-locales)
- [Documentation du projet](#documentation-du-projet)
- [Contribuer](#contribuer)

## Structure du dépôt

```text
.
├── backend/                   # API Laravel, règles métier, migrations et tests
├── frontend/                  # PWA React/Vite, API client, mock et tests
├── docker/                    # Dockerfiles, Nginx, WAF et simulateur
├── docs/
│   ├── adr/                   # Décisions d’architecture
│   ├── cas_d_utilisation/     # Parcours métier
│   └── openapi.yaml           # Contrat API cible
├── scripts/                   # Scripts du projet
├── .github/workflows/         # CI GitHub Actions
├── docker-compose.yml         # Environnement multi-services local
├── .env.docker.example        # Variables d’exemple pour Docker local
└── package.json               # Commandes racine qui délèguent au frontend
```

Les dépendances installées (`frontend/node_modules/`, `backend/vendor/`) et les builds frontend sont exclus du contrôle de version.

## Architecture

### Frontend

La PWA est une application React 19 en TypeScript, construite avec Vite. Les pages sont dans `frontend/src/pages/`, les composants partagés dans `frontend/src/ui/`, et l’accès aux données dans `frontend/src/api/`. Le client centralisé appelle Laravel avec `VITE_API_URL` (par défaut `/api/v1`) ou le mock mémoire si `VITE_USE_MOCK=true`. Vite est configuré avec les proxys de développement dans `frontend/vite.config.ts`.

Le frontend inclut le mode PWA, le cache de certaines lectures API, une gestion de jeton par onglet et des intégrations Echo/Reverb et LiveKit. Le cache local ne remplace pas la source serveur; la disponibilité des canaux, du microphone et des fonctions offline dépend de l’environnement.

### Backend

L’API Laravel 13 / PHP 8.4 applique le préfixe `/api/v1`. Les routes sont dans `backend/routes/api.php`; les services applicatifs, contrôleurs, modèles, policies et requêtes validées sont dans `backend/app/`. PostgreSQL conserve les données et ses migrations sont dans `backend/database/migrations/`. Redis prend en charge les OTP, verrous temporaires, limites de débit et files selon la configuration.

### Services Docker

La pile locale configure les services suivants :

| Service | Rôle |
|---|---|
| `waf` | Entrée HTTP via OWASP ModSecurity CRS |
| `nginx` | Sert la PWA et relaie API, Reverb, Swagger et Prism |
| `backend` | Laravel PHP-FPM |
| `postgres` | Base relationnelle |
| `redis` | Stockage temporaire, files et verrous |
| `reverb` | Serveur WebSocket Laravel |
| `worker` | Traitement des files Laravel |
| `livekit` | Serveur audio en mode local |
| `simulator` | Simulation de notifications PSP |
| `pgadmin` | Interface de gestion PostgreSQL locale |
| `swagger`, `prism` | Documentation et mock OpenAPI optionnels |

Le fichier Compose publie des ports locaux, notamment HTTP/HTTPS, LiveKit, PostgreSQL et pgAdmin. Cette configuration est conçue pour le développement : vérifiez les publications réseau et remplacez toutes les valeurs avant toute exposition hors machine locale.

## Technologies

| Domaine | Technologies configurées |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind, TanStack Query, PWA/Workbox |
| API | PHP 8.4, Laravel 13, Sanctum |
| Données | PostgreSQL, Redis |
| Événements | Laravel Reverb, Laravel Echo, Pusher JS |
| Appels | LiveKit et `livekit-client` |
| Entrée HTTP | Nginx, OWASP ModSecurity CRS |
| Tests | Vitest et Pest/PHPUnit |
| CI | GitHub Actions, contrôles qualité, Gitleaks, construction et analyse d’images |

Les versions de dépendances se trouvent dans `frontend/package.json`, `frontend/package-lock.json` et `backend/composer.json` / `backend/composer.lock`.

## Démarrage complet avec Docker

### Prérequis

- Docker Desktop ou Docker Engine avec Docker Compose v2.
- Ports disponibles pour les services que Compose publie : HTTP/HTTPS, LiveKit, PostgreSQL et outils locaux.
- Accès au téléchargement des images et paquets lors de la première construction.

### Lancer la pile

Depuis la racine du dépôt, sous PowerShell :

```bash
  cp .env.docker.example .env
docker compose up --pull always --build
```

La copie conditionnelle préserve un `.env` déjà présent. Le démarrage construit les images locales et lance les services déclarés dans Compose. Pour une exécution en arrière-plan, ajoutez `-d`; les journaux restent accessibles avec `docker compose logs -f`.

### Points d’accès locaux

| URL/port | Usage |
|---|---|
| `http://localhost` | PWA via WAF puis Nginx |
| `http://localhost/api/v1` | API Laravel par Nginx |
| `http://localhost/app` | Point de passage WebSocket Reverb; connexion configurée par Echo |
| `ws://localhost:7880` | LiveKit local; les ports média sont également configurés dans Compose |
| `http://localhost/docs/` | Swagger UI quand le profil de documentation est activé |
| `http://localhost/mock/` | Proxy Prism quand le profil de documentation est activé |
| `localhost:5432` | PostgreSQL publié pour l’accès local |
| `http://localhost:5050` | pgAdmin local |

Swagger UI, Prism, pgAdmin et leurs ports sont des outils de développement, pas des consoles publiques à exposer sans sécurisation.

### Démarrer avec documentation et mock OpenAPI

La configuration Compose actuelle déclare Swagger et Prism sans profil optionnel distinct. Pour les inclure, démarrez le Compose normal (les services sont inclus) :

```powershell
docker compose up --pull always --build
```

Les chemins `/docs/` et `/mock/` sont proxifiés par Nginx; Prism sert les chemins définis dans `docs/openapi.yaml`. L’API Laravel, elle, utilise `/api/v1`.

### Arrêter et gérer les données

```powershell
docker compose down
```

Cette commande arrête et supprime les conteneurs/réseaux Compose, en conservant les volumes nommés. La commande ci-dessous supprime aussi les volumes persistants PostgreSQL, Redis et fichiers privés; elle efface les données locales correspondantes :

```powershell
docker compose down -v
```

Pour inspecter les services et leurs journaux :

```powershell
docker compose ps
docker compose logs -f backend nginx
```

## Développement séparé

### Frontend

Node.js 24 ou supérieur est indiqué par `frontend/package.json`. Depuis la racine :

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev
```

Pour utiliser le serveur simulé en mémoire, définissez `VITE_USE_MOCK=true` avant de lancer Vite. Sinon, le frontend appelle l’API configurée. Les commandes racine définies dans `package.json` délèguent également les commandes `dev`, `build` et `check` au frontend.

### Backend

Prérequis : PHP 8.4, Composer 2, PostgreSQL et Redis si les drivers correspondants restent actifs dans `.env`. Depuis la racine :

```powershell
Set-Location backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Configurez la connexion PostgreSQL/Redis et les autres variables dans `backend/.env`, puis :

```powershell
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Laravel est alors disponible sur `http://127.0.0.1:8000`; ses routes API sont sous `/api/v1`. La connexion frontend séparée passe par le proxy Vite de `frontend/vite.config.ts`. La cible `/api` utilise `VITE_API_PROXY` (valeur par défaut `http://localhost`); le proxy WebSocket `/app` utilise `VITE_REVERB_PROXY` (valeur par défaut `ws://localhost`). Pour un backend local sur le port 8000, définissez par exemple :

```powershell
$env:VITE_API_PROXY = "http://127.0.0.1:8000"
$env:VITE_REVERB_PROXY = "ws://127.0.0.1:8080"
npm --prefix frontend run dev
```

Adaptez le port Reverb à la configuration utilisée et assurez-vous que l’application autorise la connexion WebSocket depuis l’origine de développement.

## Configuration frontend et backend

### Variables frontend

Le fichier `frontend/.env.example` documente notamment `VITE_API_URL`, `VITE_USE_MOCK`, `VITE_LIVEKIT_URL` et les paramètres Reverb. Toutes les variables `VITE_*` intégrées au bundle sont visibles dans le navigateur; n’y placez ni secret PSP, ni clé privée, ni mot de passe.

### Variables Docker locales

Le fichier `.env.docker.example` contient des exemples pour :

- `APP_ENV`, `APP_DEBUG`, `APP_URL`, `APP_KEY` et le domaine local.
- `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.
- `OTP_DEMO_CODE` et `PAYMENT_DEMO_OTP_CODE` pour les démonstrations locales.
- `REVERB_APP_*`, `LIVEKIT_API_*` et `PAYMENT_WEBHOOK_SECRET`.
- `MODSEC_RULE_ENGINE`, `WAF_PARANOIA` et les domaines Sanctum.

Compose permet aussi de fournir des valeurs par variables du shell ou par fichier `.env` à la racine. Pour lancer une configuration explicite :

```powershell
docker compose --env-file .env.docker.example config
```

Le fichier d’exemple contient des identifiants locaux en clair : ne les réutilisez pas sur un serveur partagé. N’incorporez jamais de secrets dans les Dockerfiles, arguments de build ou images.

## Routes et contrat API

Le contrat cible est `docs/openapi.yaml`; les routes applicatives sont déclarées dans `backend/routes/api.php`. Pour afficher la liste effective :

```powershell
Set-Location backend
php artisan route:list --path=api
```

Les groupes couvrent notamment l’authentification OTP, les justificatifs/fichiers, demandes et offres, missions, messagerie, appels, paiements et reçus, litiges, avis, modération, administration et webhooks PSP. Les rôles et permissions sont validés côté backend.

Swagger UI présente le contrat, et Prism peut simuler des réponses décrites par OpenAPI. Une réponse Prism ne prouve pas que la route Laravel correspondante est implémentée ou disponible. Après chaque évolution d’API, mettez à jour le contrat, les types frontend et les tests concernés.

## Tests et intégration continue

### Frontend

Depuis `frontend/` :

```powershell
npm ci
npm run lint
npm test
npm run build
```

`npm run check` enchaîne `npm test` et `npm run build`; le lint doit être lancé séparément. La CI possède aussi des étapes TypeScript dédiées, selon les scripts CI définis dans le workflow.

### Backend

Depuis `backend/`, avec une base PostgreSQL de test distincte :

```powershell
composer lint
composer analyse
composer test
composer check
```

`composer check` enchaîne lint, analyse statique et tests. Ne lancez pas les tests contre une base de développement contenant des données utiles.

### Pipeline CI

Le workflow `.github/workflows/ci.yml` configure PostgreSQL et Redis pour le backend, installe PHP 8.4 et Node.js 24, puis lance lint, analyse statique et tests backend, contrôles frontend, analyse Gitleaks, validation Compose, constructions d’images et scans Trivy. **À vérifier avant de se fier au pipeline :** le workflow appelle `npm run typecheck` et `npm run test:run`, mais les scripts actuels de `frontend/package.json` exposent `build` et `test` sans ces alias. Alignez les scripts du manifeste et ceux du workflow; la réussite doit être confirmée sur l’exécution GitHub Actions du commit concerné.

## Sécurité et données locales

- Les valeurs de `.env.docker.example` sont uniquement destinées à une machine de développement.
- Les mots de passe, clés et secrets réels doivent être fournis par un gestionnaire de secrets ou par l’environnement d’exécution; ne les commitez pas.
- Les variables `VITE_*` sont publiques une fois compilées.
- PostgreSQL et pgAdmin ont des ports publiés dans la configuration Compose; n’exposez pas ces ports publiquement sans règles réseau adaptées.
- Les volumes contiennent les données locales. `docker compose down -v` est destructif pour ces volumes.
- Le simulateur PSP n’est pas un prestataire de paiement réel.
- La configuration WAF de développement ne remplace pas un audit, un HTTPS correctement configuré ni le durcissement d’un déploiement.

## Documentation du projet

| Sujet | Fichier |
|---|---|
| Vue d’ensemble, démarrage et contributions | `README.md` |
| API Laravel | [backend/README.md](backend/README.md) |
| PWA frontend | [frontend/README copy.md](frontend/README%20copy.md) |
| Contrat API cible | [docs/openapi.yaml](docs/openapi.yaml) |
| Décisions d’architecture | [docs/adr/](docs/adr/) |
| Parcours métier | [docs/cas_d_utilisation/parcours.md](docs/cas_d_utilisation/parcours.md) |
| Déploiement et services | [docker-compose.yml](docker-compose.yml) et [docker/](docker/) |

## Contribuer

1. Vérifiez l’état Git et la branche avant de modifier ou de committer.
2. Consultez les routes et modèles existants avant d’ajouter un endpoint ou une migration.
3. Validez les entrées et les autorisations côté serveur; ne vous fiez jamais uniquement au frontend.
4. Ajoutez ou adaptez des tests couvrant le comportement et les refus d’accès.
5. Gardez cohérents OpenAPI, backend, types frontend et documentation.
6. Lancez les contrôles pertinents et ne déclarez comme réussis que les contrôles effectivement exécutés.
7. Gardez les secrets hors des commits et distinguez les parcours de démonstration des intégrations réelles.
