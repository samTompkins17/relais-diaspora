# Backend — Relais Diaspora

Ce dossier contient l'API Laravel de Relais Diaspora. Il met en œuvre les comptes et la validation des intervenants, les demandes et offres, les missions, les fichiers, le chat et sa modération, les paiements et litiges, l'administration ainsi que les jetons d'appel LiveKit.

> [!NOTE]
> Le contrat [../docs/openapi.yaml](../docs/openapi.yaml) et la collection [../docs/relais-diaspora.postman_collection.json](../docs/relais-diaspora.postman_collection.json) décrivent les routes métier. Pour connaître les routes réellement chargées par cette copie du projet, lancez `php artisan route:list --path=api`.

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

Laravel sert normalement l'application sur `http://127.0.0.1:8000`; ses routes API sont préfixées par `/api/v1`. `GET /api/v1/auth/me` renvoie le profil de la session ou du jeton Sanctum courant. `GET /api/user` est la route d'exemple du squelette Laravel; ce n'est pas le contrat métier principal.

N'utilisez pas la base de développement pour les tests. La configuration PHPUnit cible PostgreSQL `relais_test`; la CI crée une base de test dédiée.

## Vérifier les routes disponibles

Depuis `backend/` :

```powershell
php artisan route:list
php artisan route:list --path=api
```

Consultez toujours la liste des routes et leur code avant de bâtir un client sur une opération attendue dans OpenAPI. Le contrat peut évoluer avant son implémentation effective.

## API actuelle et contrat OpenAPI

Laravel ajoute le préfixe `/api/v1` aux routes déclarées dans `routes/api.php`. Les parcours API sont documentés dans [OpenAPI](../docs/openapi.yaml) et dans la collection [Postman](../docs/relais-diaspora.postman_collection.json). Les principaux domaines couverts sont :

| Domaine | Exemples d'opérations disponibles |
|---|---|
| Authentification et intervenants | inscription, connexion/OTP, déconnexion, profil, dépôt et modération des justificatifs |
| Fichiers | téléversement privé et téléchargement avec contrôle d'accès |
| Demandes et offres | publication, consultation, modification, annulation et sélection d'une offre |
| Missions | étapes, livraison, avis, messagerie et jeton d'appel |
| Paiements et litiges | paiement, OTP, confirmation, reçu, webhook et résolution de litige |
| Modération et administration | alertes, décisions, gestion des comptes, paramètres et journal d'audit |
| Temps réel | autorisation d'abonnement aux canaux Reverb |

Le contrat et le backend sont alignés sur les principaux parcours implémentés. Ils peuvent néanmoins évoluer séparément : si une réponse, une validation ou une route change, mettez à jour OpenAPI et la collection Postman dans le même changement, puis vérifiez-les avec `php artisan route:list --path=api` et les tests concernés. Les réponses métier utilisent les champs documentés comme `pseudonyme`, `role` et `statut`; les contrôles d'accès sont appliqués côté Laravel par Sanctum, les middlewares de rôle et les policies.

## Structure actuelle

```text
backend/
├── app/
│   ├── Application/         # Cas d'utilisation et services métier par module
│   ├── Broadcasting/        # Autorisation des canaux Reverb
│   ├── Console/             # Commandes Artisan, dont la simulation PSP
│   ├── Domain/              # Types et règles métier par module
│   ├── Events/              # Événements diffusés en temps réel
│   ├── Http/                # Contrôleurs API, requêtes, ressources et middleware
│   ├── Jobs/                # Traitements asynchrones
│   ├── Models/              # Modèles Eloquent
│   ├── Policies/            # Autorisations sur les ressources
│   └── Providers/           # Fournisseurs de services Laravel
├── bootstrap/               # Bootstrap et configuration du chargement
├── config/                  # Configuration Laravel
├── database/
│   ├── factories/           # Factories
│   ├── migrations/          # Schéma Laravel présent dans le dépôt
│   └── seeders/             # Seeders
├── routes/
│   ├── api.php              # Routes REST versionnées /api/v1
│   ├── console.php          # Commandes Artisan
│   └── web.php              # Routes web
├── tests/
│   ├── Feature/              # Tests d'intégration HTTP
│   └── Unit/                 # Tests unitaires
├── composer.json             # Dépendances, scripts et autoload PHP
└── phpunit.xml               # Suites et configuration des tests
```

Les migrations définissent les tables de l'application et leurs contraintes. PostgreSQL conserve les données métier et Redis sert notamment aux OTP, verrous d'idempotence, limites de débit et files temporaires.

En environnement local, le code OTP de connexion est `482915` par défaut (modifiable via `OTP_DEMO_CODE`). Les environnements autres que `local` continuent de générer un code aléatoire.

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

La suite couvre les principaux parcours métier : authentification, fichiers et vérification, demandes et offres, missions, détection et modération, paiements et litiges, administration et appels. `composer check` exécute le lint, l'analyse statique et Pest; le pipeline CI ajoute la validation Composer, les contrôles du frontend, Gitleaks, la construction des images et Trivy.

## Architecture cible et règles de travail

Les ADR du dossier [../docs/adr/](../docs/adr/) visent un monolithe modulaire API-first, avec Laravel, PostgreSQL, Redis et Sanctum. Le contrat API versionné est dans [../docs/openapi.yaml](../docs/openapi.yaml). Les modèles relationnels et les scénarios sont documentés dans [../docs/](../docs/).

Certaines routes du contrat sont encore des fonctionnalités futures. C'est notamment le cas des avis (`POST /api/v1/missions/{id}/reviews`, `GET /api/v1/intervenants/{id}/reviews`), des paiements par jalon, et des ressources CRUD pour consulter ou modifier les paramètres et comptes administrateur. La présence d'une route dans OpenAPI ou Postman ne garantit pas à elle seule qu'elle est implémentée : vérifiez `php artisan route:list --path=api` et les tests. Les appels audio utilisent le jeton LiveKit; l'interface doit encore intégrer un client LiveKit pour rejoindre effectivement la salle.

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
