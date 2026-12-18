# Relais Diaspora

Relais Diaspora est une application web progressive qui met en relation des clients de la diaspora avec des intervenants locaux. Un client publie une demande, reçoit des offres et suit la mission à distance. Un intervenant soumet son dossier, propose ses services et partage les étapes de réalisation. La plateforme fournit aussi une messagerie modérée, des paiements simulés, la gestion des litiges et des espaces de modération/administration.

Le dépôt réunit une PWA React/TypeScript, une API Laravel versionnée, des documentations OpenAPI et métier, ainsi qu’une pile locale Docker Compose avec PostgreSQL, Redis, Reverb, LiveKit, Nginx/WAF et simulateur PSP.

> [!IMPORTANT]
> Les paiements sont simulés et ne déplacent pas de fonds réels. Les valeurs de `.env.docker.example` sont réservées au développement local, ne sont ni des secrets de production ni des identifiants sûrs. Le contrat OpenAPI décrit l’interface attendue; pour connaître les routes réellement chargées, exécutez `php artisan route:list --path=api` depuis `backend/`. Les fonctionnalités temps réel, audio et offline doivent être vérifiées dans l’environnement cible.

## Sommaire

- [Structure du dépôt](#structure-du-dépôt)
- [Architecture](#architecture)
- [Technologies](#technologies)
- [Démarrage en une commande](#démarrage-en-une-commande)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Développement séparé](#développement-séparé)
- [Configuration frontend et backend](#configuration-frontend-et-backend)
- [Routes et contrats API](#routes-et-contrats-api)
- [Dossier de conception et architecture](#dossier-de-conception-et-architecture)
- [Tests et pipeline CI](#tests-et-pipeline-ci)
- [Sécurité et données locales](#sécurité-et-données-locales)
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

## Livrables du projet

| Livrable | État et emplacement |
|---|---|
| Lancement local en une commande | `docker compose up --pull always --build` depuis la racine; Compose applique migrations et seeders en environnement local |
| Comptes de démonstration | `backend/database/seeders/DemoSeeder.php`; identifiants et différences mock/API documentés ci-dessous |
| Conception et architecture | Cahier des charges et DDD PDF dans `docs/`, fiches ADR dans `docs/adr/`, diagrammes MCD/MLD, états, séquences et parcours métier |
| Contrat d’API | `docs/openapi.yaml` |
| Collections de requêtes | Collection Bruno `docs/bruno/Relais Diaspora API/`; collection et environnement Postman sous `docs/` |
| PWA et API | Code React dans `frontend/src/`, API Laravel et routes dans `backend/`; tests présents dans les deux projets |
| Conteneurisation | `docker-compose.yml`, `docker/Dockerfile.backend`, `docker/Dockerfile.frontend`, `docker/Dockerfile.simulator`, Nginx et WAF dans `docker/` |
| Pipeline CI | `.github/workflows/ci.yml`: backend, frontend, Gitleaks, configuration/build Docker et scans Trivy |

**État fonctionnel à distinguer :** le dépôt contient les interfaces et les opérations API listées dans Laravel; OpenAPI et Bruno/Postman incluent aussi des opérations de conception qui peuvent ne pas être chargées. Vérifiez les routes avec `php artisan route:list --path=api` et les tests associés. La présence d’un écran ou d’un exemple de collection ne prouve pas à elle seule l’intégration complète d’un parcours.

## Démarrage en une commande

### Prérequis

- Docker Desktop ou Docker Engine avec Docker Compose v2 démarré.
- Depuis la racine du dépôt, des ports libres pour HTTP, HTTPS, LiveKit et les outils de développement publiés par Compose.
- Une connexion Internet pour télécharger les images et dépendances lors de la première construction.

### Lancer l’application

Depuis la racine du dépôt, lancez cette commande :

```powershell
docker compose up --pull always --build
```

C’est la commande de démarrage complète : Compose récupère les images, construit les images applicatives, démarre les services, attend PostgreSQL/Redis selon les dépendances configurées, applique les migrations et lance les seeders de démonstration quand `APP_ENV=local`. La PWA est servie à `http://localhost`.

Un fichier `.env` n’est pas requis pour les valeurs locales par défaut. Pour personnaliser l’environnement sans modifier les fichiers du dépôt, créez d’abord `.env` depuis `.env.docker.example` et adaptez les valeurs; cette étape est optionnelle et n’écrasez pas un `.env` déjà présent. Les valeurs par défaut et les comptes de démonstration sont réservés au développement local.

Pour démarrer en arrière-plan, ajoutez `-d` :

```powershell
docker compose up --pull always --build -d
```

Consultez les journaux avec `docker compose logs -f` ou, par exemple, `docker compose logs -f backend nginx`.

### Points d’accès locaux

| URL/port | Usage |
|---|---|
| `http://localhost` | PWA via WAF puis Nginx |
| `http://localhost/api/v1` | API Laravel par Nginx |
| `http://localhost/app` | Point de passage WebSocket Reverb; connexion configurée par Echo |
| `ws://localhost:7880` | LiveKit local; les ports média sont également configurés dans Compose |
| `http://localhost/docs/` | Swagger UI, service inclus dans la configuration Compose; consultez aussi `http://localhost:8081/docs` si le chemin Nginx ne répond pas |
| `http://localhost/mock/` | Proxy Prism, service inclus dans la configuration Compose |
| `localhost:5432` | PostgreSQL publié pour l’accès local |
| `http://localhost:5050` | pgAdmin local |

Swagger UI, Prism, pgAdmin et leurs ports sont des outils de développement, pas des consoles publiques à exposer sans sécurisation.

Swagger UI et Prism sont inclus dans la configuration Compose normale et accessibles via `/docs/` et `/mock/`. Swagger UI publie aussi le port `8081`; consultez sa configuration si le proxy `/docs/` par Nginx ne répond pas. Prism répond selon les chemins OpenAPI, qui ne reprennent pas forcément le préfixe Laravel `/api/v1`.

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

## Comptes de démonstration

Le seeder `backend/database/seeders/DemoSeeder.php` crée les comptes ci-dessous au démarrage Docker local (`APP_ENV=local`). Ils partagent le mot de passe `demo1234` par défaut; `DEMO_PASSWORD` permet de le remplacer.

| Rôle | Courriel | Mot de passe local par défaut |
|---|---|---|
| Client | `ama@exemple.com` | `demo1234` |
| Intervenant validé | `koffi@exemple.com` | `demo1234` |
| Responsable | `responsable@exemple.com` | `demo1234` |
| Administrateur | `admin@exemple.com` | `demo1234` |

Le seeder crée aussi `admin@demo.tg`, `responsable@demo.tg`, `client@demo.tg` et `livreur@demo.tg` avec le même mot de passe local par défaut. Ces comptes et identifiants sont publics dans le dépôt : usage local uniquement, jamais en production.

**OTP avec l’API réelle :** après la connexion, le backend renvoie `otp_code` dans la réponse uniquement en environnement `local`; le frontend peut alors l’afficher sur l’écran OTP. Le service d’authentification génère un code aléatoire hors mode testing; le code de connexion fixe `482915` appartient au mock, pas à l’API réelle.

**Mode mock du frontend :** depuis PowerShell à la racine, lancez `$env:VITE_USE_MOCK = "true"; npm --prefix frontend run dev`. Le mot de passe est `demo1234`, le code OTP est `482915` et le code de remise est `482913`. Le mock garde ses données en mémoire : elles sont réinitialisées quand son processus/page est relancé. Les comptes rapides affichés dans l’écran de connexion sont ceux du tableau ci-dessus.

Les valeurs `PAYMENT_DEMO_OTP_CODE` et `OTP_DEMO_CODE` ne doivent pas être interprétées comme l’OTP fixe de connexion réelle; `PAYMENT_DEMO_OTP_CODE` concerne l’OTP de démonstration du paiement, tandis que l’OTP de connexion local est généré et renvoyé par l’API.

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

## Routes et contrats API

Le contrat cible est `docs/openapi.yaml`; les routes applicatives sont déclarées dans `backend/routes/api.php`. Pour afficher la liste effective :

```powershell
Set-Location backend
php artisan route:list --path=api
```

Les groupes couvrent notamment l’authentification OTP, les justificatifs/fichiers, demandes et offres, missions, messagerie, appels, paiements et reçus, litiges, avis, modération, administration et webhooks PSP. Les rôles et permissions sont validés côté backend.

Swagger UI présente le contrat, et Prism peut simuler des réponses décrites par OpenAPI. Une réponse Prism ne prouve pas que la route Laravel correspondante est implémentée ou disponible. Après chaque évolution d’API, mettez à jour le contrat, les types frontend et les tests concernés.

### Bruno et Postman

Le dépôt fournit les deux formats de collection :

- **Bruno :** ouvrez le dossier `docs/bruno/Relais Diaspora API/` dans Bruno et choisissez l’environnement local Docker ou l’environnement Prism mock. Le `baseUrl` Docker pointe sur `http://localhost/api/v1`; l’environnement Prism utilise `http://localhost/mock`.
- **Postman :** importez `docs/relais-diaspora.postman_collection.json`, puis `docs/relais-diaspora.postman_environment.json`. L’environnement local utilise `http://localhost/api/v1`; renseignez le jeton et les identifiants de ressources pendant vos tests.
- **OpenAPI :** `docs/openapi.yaml` est le contrat de référence pour les chemins, schémas et exemples prévus.

Une collection est une aide pour explorer les requêtes; certaines opérations du contrat ou des collections peuvent différer de la version réellement chargée par Laravel. Confirmez toujours l’endpoint dans `php artisan route:list --path=api`.

## Dossier de conception et architecture

Les documents du dossier `docs/` complètent l’application et les tests :

| Contenu | Emplacement | Utilité |
|---|---|---|
| Cahier des charges et DDD | `docs/*.pdf` | Besoins fonctionnels et modèle métier |
| Fiches de décision (ADR) | `docs/adr/` | Décisions sur architecture, stockage et sécurité |
| OpenAPI | `docs/openapi.yaml` | Contrat HTTP cible |
| Bruno et Postman | `docs/bruno/`, `docs/relais-diaspora.postman_collection.json` | Requêtes API et environnements de test |
| Parcours métier | `docs/cas_d_utilisation/` | Parcours utilisateur et scénarios alternatifs |
| Modèles MCD/MLD | `docs/mcd/`, `docs/mld/` | Modélisation conceptuelle et logique des données |
| États et séquences | `docs/etat/`, `docs/sequences/` | Transitions et échanges métier |

Les fiches ADR expliquent les choix retenus et leurs conséquences; elles ne remplacent pas les migrations ni le code. En cas de divergence, les routes Laravel, les validations, les tests et les migrations indiquent le comportement implémenté.

### Principaux documents de conception

- `docs/cahier-des-charges-relais-diaspora-8-jours-6b0c94eecdc4d779171809.pdf` : cahier des charges.
- `docs/DDD_Relais_Diaspora_19_tables.pdf` : document de domaine et données.
- `docs/adr/ADR-001-monolithe-modulaire.md` : architecture modulaire.
- `docs/adr/ADR-002-postgresql-redis.md` : persistance et données temporaires.
- `docs/adr/ADR-003-authentification-securite.md` : authentification et sécurité.
- `docs/cas_d_utilisation/parcours.md`, `docs/etat/`, `docs/mcd/`, `docs/mld/` et `docs/sequences/` : parcours, modèles et diagrammes.

## Tests et pipeline CI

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

Le workflow `.github/workflows/ci.yml` est déclenché sur les push et pull requests vers `main` et `develop`. Il configure PostgreSQL et Redis pour le backend, installe PHP 8.4 et Node.js 24, puis prévoit lint, analyse statique et tests backend, contrôles frontend, analyse Gitleaks, validation Compose, constructions d’images et scans Trivy.

> [!WARNING]
> Le workflow appelle `npm run typecheck` et `npm run test:run`, mais les scripts actuels de `frontend/package.json` exposent `build` et `test` sans ces alias. Il faut harmoniser les scripts du manifeste et ceux du workflow avant de considérer le pipeline comme opérationnel. Une réussite doit être confirmée sur une exécution GitHub Actions du commit concerné.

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
