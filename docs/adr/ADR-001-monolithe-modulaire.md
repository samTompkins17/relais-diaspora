# ADR-001 — Adoption d’une architecture en monolithe modulaire

- **Projet :** Relais Diaspora
- **Date :** 01/12/2026
- **Catégorie :** Architecture logicielle

## 1. Contexte

Relais Diaspora est une application web progressive (PWA) permettant à des clients situés à l’étranger de publier des demandes, de choisir des intervenants, de suivre des missions et d’effectuer des paiements. La plateforme intègre également une messagerie avec détection des tentatives d’échange de contacts, des appels audio et un back-office.

Le projet doit être réalisé en huit jours par un binôme. L’architecture doit séparer les responsabilités tout en restant simple à développer, tester et déployer. Le cahier des charges prévoit un **monolithe modulaire, API-first**, organisé autour des domaines Identité, Demandes, Messagerie, Modération et Paiement.

## 2. Options envisagées

| Option | Avantages | Inconvénients |
|---|---|---|
| Monolithe classique | Simple à développer et à déployer | Risque de mélanger les responsabilités |
| Monolithe modulaire | Séparation des domaines et simplicité de déploiement | Exige une organisation rigoureuse du code |
| Microservices | Déploiement indépendant et évolutivité par service | Complexité réseau, communication interservices et exploitation |

## 3. Décision retenue

Nous adoptons une **architecture en monolithe modulaire API-first avec Laravel**.

L’application sera organisée autour des modules métier suivants :

- **Identité :** inscription, connexion, rôles et validation des intervenants.
- **Demandes :** publication des demandes et gestion des offres.
- **Messagerie :** conversations rattachées aux missions.
- **Modération :** détection des coordonnées, journalisation et alertes.
- **Paiement :** séquestre simulé, confirmations et gestion des litiges.

### Organisation concrète du code

Les responsabilités sont réparties dans les dossiers Laravel existants, plutôt que dans un dossier séparé pour chaque couche :

- **Entrée et présentation HTTP :** `backend/routes/` et `backend/app/Http/` (contrôleurs, validation des requêtes, middleware et ressources JSON).
- **Cas d’utilisation :** `backend/app/Application/`, organisé par module (`Identity`, `Requests`, `Missions`, `Moderation`, `Payments`, `Admin`, `Calls` et `Files`). Ces services coordonnent les actions de l’application.
- **Domaine :** `backend/app/Domain/`, également organisé par module. On y trouve principalement les énumérations et les règles propres au métier.
- **Accès aux données et intégration Laravel :** `backend/app/Models/` pour Eloquent, `backend/app/Policies/` pour les autorisations, `backend/app/Jobs/` et `backend/app/Console/` pour les traitements asynchrones et commandes. Il n’existe pas de dossier `Infrastructure` dédié.

Cette structure décrit l’organisation du code telle qu’elle existe; elle ne signifie pas que chaque classe respecte déjà parfaitement ces limites. Par exemple, `backend/app/Domain/Identity/VerificationService.php` et `backend/app/Domain/Files/FileService.php` déclarent le namespace `App\Application\...`, tandis que les services correspondants sont aussi présents sous `backend/app/Application/`. Ce décalage doit être résorbé afin que le chemin, le namespace et l’emplacement de chaque responsabilité soient cohérents.

L’API REST sera accessible sous le préfixe `/api/v1`. La PWA React consommera cette API. Une future application mobile pourra réutiliser le même contrat d’API et les mêmes fonctionnalités métier.

## 4. Conséquences

### Conséquences positives
- Développement et déploiement simplifiés.
- Séparation claire des responsabilités métier.
- Réutilisation des fonctionnalités entre les interfaces.
- Tests organisés par domaine fonctionnel.
- Possibilité de faire évoluer certains modules ultérieurement.

### Conséquences négatives
- Les modules partagent le même processus applicatif.
- Une mauvaise séparation peut créer des dépendances fortes entre modules.
- La montée en charge indépendante d’un module est limitée.

## 5. Alternatives écartées

Les microservices sont écartés pour cette première version en raison de leur coût opérationnel et de leur complexité, disproportionnés pour un projet de huit jours.

Kubernetes est également hors du périmètre obligatoire. Le déploiement sera réalisé avec Docker Compose.

## 6. Références

- Cahier des charges Relais Diaspora, sections « Architecture système et sécurité », « Technologies obligatoires » et « Conception, tests et DevOps ».
