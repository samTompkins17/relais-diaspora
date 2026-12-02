# Backend — Relais Diaspora

Ce dossier contient l'application API Laravel. Le backend est destiné à fournir les règles métier et les données consommées par le frontend; ce guide sépare clairement le squelette applicatif actuel de l'architecture cible.

> [!IMPORTANT]
> L'application est encore proche du squelette Laravel. Les routes API actuelles se limitent à `GET /api/user` protégé par `auth:sanctum`; les contrôleurs métier, les modules de demandes/offres/missions/paiements et le modèle métier à 19 tables ne sont pas encore implémentés ici. Le contrat [../docs/openapi.yaml](../docs/openapi.yaml) et les documents de conception décrivent la cible, pas l'état des routes disponibles.

## Prérequis

- PHP 8.4 ou supérieur compatible avec `backend/composer.json`.
- Composer 2.
- PostgreSQL pour le développement et les tests configurés par le projet.
- Extensions PHP utilisées par le projet et la CI, notamment `pdo_pgsql`, `mbstring`, `redis` et `gd`.
- Redis si vous utilisez les drivers Redis configurés pour les services Docker.

L'environnement Docker est le chemin le plus simple si vous ne souhaitez pas installer et configurer ces services localement. Le guide de démarrage est dans le [README global](../README.md).

## Installation locale

Dans PowerShell, depuis la racine du dépôt :

```powershell
Set-Location backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Éditez ensuite `backend/.env` pour renseigner une base PostgreSQL accessible (hôte, nom, utilisateur et mot de passe). L'exemple du dépôt utilise PostgreSQL et définit des drivers de session/cache/queue; les services correspondants doivent être disponibles si vous conservez ces valeurs.

Créez ou mettez à jour le schéma et démarrez le serveur :

```powershell
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Laravel sert normalement l'application sur `http://127.0.0.1:8000`. La route API existante de démonstration est `GET /api/user` et exige l'authentification Sanctum. La versionnée `/api/v1` décrite par OpenAPI n'est pas encore présente dans les routes Laravel actuelles.

N'utilisez pas la base de développement pour les tests. La configuration PHPUnit cible PostgreSQL `relais_test`; la CI crée une base de test dédiée.

## Vérifier les routes disponibles

Depuis `backend/` :

```powershell
php artisan route:list
php artisan route:list --path=api
```

Consultez toujours la liste des routes et leur code avant de bâtir un client sur une opération attendue dans OpenAPI. Le contrat peut évoluer avant son implémentation effective.

## Structure actuelle

```text
backend/
├── app/
│   ├── Http/Controllers/    # Contrôleur de base seulement à ce stade
│   ├── Models/              # Modèle User du squelette Laravel
│   └── Providers/           # Fournisseurs de services Laravel
├── bootstrap/               # Bootstrap et configuration du chargement
├── config/                  # Configuration Laravel
├── database/
│   ├── factories/           # Factories
│   ├── migrations/          # Schéma Laravel présent dans le dépôt
│   └── seeders/             # Seeders
├── routes/
│   ├── api.php              # Route API /user de démonstration
│   ├── console.php          # Commandes Artisan
│   └── web.php              # Routes web
├── tests/
│   ├── Feature/              # Tests d'intégration HTTP
│   └── Unit/                 # Tests unitaires
├── composer.json             # Dépendances, scripts et autoload PHP
└── phpunit.xml               # Suites et configuration des tests
```

Les migrations présentes créent notamment les tables Laravel d'utilisateurs, sessions, cache, jobs et jetons personnels. Elles ne constituent pas encore le modèle métier complet défini dans les documents de conception.

## Scripts Composer

À exécuter depuis `backend/` :

| Commande | Fonction |
|---|---|
| `composer test` | Vide la configuration en cache puis exécute `php artisan test` |
| `composer lint` | Vérifie le format PHP avec Laravel Pint (`pint --test`) |
| `composer analyse` | Exécute PHPStan/Larastan |
| `composer quality` | Enchaîne lint et analyse statique |
| `composer check` | Enchaîne quality et tests |
| `php artisan migrate` | Applique les migrations sur la base configurée |
| `php artisan migrate:status` | Affiche l'état des migrations |

## Tester

Les tests sont définis sous `tests/Unit` et `tests/Feature` avec Pest/PHPUnit. Lancez-les contre une base PostgreSQL réservée aux tests :

```powershell
composer test
```

La suite actuelle est minimale et contient les tests d'exemple Laravel; elle ne couvre pas encore les parcours métier prévus. `composer check` exécute la vérification de style, l'analyse statique et les tests, comme le pipeline CI.

## Architecture cible et règles de travail

Les ADR du dossier [../docs/adr/](../docs/adr/) visent un monolithe modulaire API-first, avec Laravel, PostgreSQL, Redis et Sanctum. Le contrat API versionné est dans [../docs/openapi.yaml](../docs/openapi.yaml). Les modèles relationnels et les scénarios sont documentés dans [../docs/](../docs/).

Pour les avis, le contrat cible prévoit `POST /api/v1/missions/{id}/reviews` pour en déposer un sur l'intervenant lié à la mission, puis `GET /api/v1/intervenants/{id}/reviews` pour les consulter avec pagination et résumé des notes. L'intervenant cible est déterminé par l'offre de la mission; l'identifiant n'est pas fourni par le client dans la requête. Ces routes et la table métier `reviews` ne sont pas encore implémentées dans le backend.

Lors de l'implémentation :

1. Vérifiez si une route, migration, règle d'autorisation ou un modèle existe déjà avant d'en ajouter un.
2. Utilisez les migrations comme source de vérité pour le schéma réellement livré; ne supposez pas que les diagrammes de conception ont déjà été migrés.
3. Validez les entrées et contrôlez l'accès à la ressource côté serveur; ne vous fiez jamais uniquement au frontend.
4. Ajoutez des tests de fonctionnalité pour les routes et permissions, et des tests unitaires pour la logique métier isolable.
5. Si le comportement API change, mettez à jour le contrat OpenAPI et les documents directement concernés.
6. Gardez les secrets dans l'environnement local ou le gestionnaire de secrets approprié, jamais dans le dépôt.

## Exécution dans Docker

À la racine, `docker compose up --build` lance la pile configurée. Le service `backend` attend PostgreSQL et Redis; il applique les migrations lorsque `RUN_MIGRATIONS=true`. Reverb et le worker réutilisent l'image backend avec des commandes dédiées.

Les valeurs de `.env.docker.example` sont pour un environnement local uniquement. Pour l'architecture et les autres services, consultez le [README global](../README.md) et [../docker-compose.yml](../docker-compose.yml).
