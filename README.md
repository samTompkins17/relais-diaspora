# Relais Diaspora

Relais Diaspora est un projet de plateforme web destinée à mettre en relation des clients de la diaspora avec des intervenants locaux. La cible fonctionnelle prévoit des demandes de services, des offres, le suivi des missions, une messagerie protégeant les coordonnées personnelles et un paiement simulé.

> [!IMPORTANT]
> Le dépôt contient actuellement les bases techniques et les documents de conception, mais pas encore l'ensemble des fonctionnalités décrites par le cahier des charges. Le frontend est encore l'écran de démarrage React/Vite et l'API Laravel ne contient qu'une route utilisateur de démonstration. Les parcours métier de `docs/openapi.yaml` sont un contrat cible, pas la preuve qu'ils sont déjà implémentés. Consultez les README du [frontend](frontend/README.md) et du [backend](backend/README.md) avant de commencer une fonctionnalité.

## Sommaire

- [Structure du dépôt](#structure-du-dépôt)
- [Technologies](#technologies)
- [Démarrage complet avec Docker](#démarrage-complet-avec-docker)
- [Développement séparé](#développement-séparé)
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
| Interface | React 19, Vite 8, JavaScript/JSX et outillage TypeScript |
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

Dans un terminal :

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite affiche l'adresse locale, normalement `http://localhost:5173`. Le frontend actuel est un écran de démarrage; les instructions de développement et les scripts sont détaillés dans [frontend/README.md](frontend/README.md).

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

L'API Laravel est alors normalement disponible sous `http://127.0.0.1:8000/api`. La route réellement présente actuellement est `GET /api/user`; voir [backend/README.md](backend/README.md) pour les prérequis, tests et limites actuelles.

Le serveur Vite n'a pas de proxy API défini dans sa configuration actuelle. Lorsqu'une fonctionnalité frontend appellera Laravel en développement séparé, configurez le proxy ou la politique CORS adaptée avant d'effectuer des requêtes entre les deux origines.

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
