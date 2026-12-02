# ADR-002 — Choix de PostgreSQL et Redis pour la gestion des données

- **Projet :** Relais Diaspora
- **Date :** 01/12/2026
- **Catégorie :** Persistance et cache

## 1. Contexte

Relais Diaspora manipule des comptes utilisateurs, demandes, offres, missions, étapes de suivi, preuves, messages, alertes de modération, paiements, confirmations, litiges et journaux financiers.

Certaines données doivent être conservées durablement et respecter des contraintes d’intégrité. D’autres sont temporaires : codes OTP, compteurs de tentatives, verrous contre les opérations répétées et données utilisées par la détection de contacts.

Le dictionnaire des données définit 19 tables métier. Il prévoit également Redis pour les données temporaires, le cache et les files de traitement.

## 2. Options envisagées

| Option | Avantages | Inconvénients |
|---|---|---|
| PostgreSQL seul | Stockage relationnel et transactions | Moins adapté à certains usages temporaires et au cache |
| Redis seul | Accès rapide aux données | Ne convient pas comme stockage métier durable principal |
| PostgreSQL + Redis | Persistance métier et gestion rapide du temporaire | Deux systèmes à configurer et maintenir |

## 3. Décision retenue

Nous adoptons **PostgreSQL comme base de données principale et Redis comme système complémentaire de cache, de données temporaires et de files de traitement**.

### 3.1 PostgreSQL : stockage métier durable

PostgreSQL stockera les 19 tables métier définies dans le DDD :

`users`, `intervenant_profiles`, `requests`, `request_items`, `offers`, `missions`, `mission_steps`, `construction_milestones`, `files`, `messages`, `detection_logs`, `alerts`, `payments`, `ledger_entries`, `webhook_events`, `disputes`, `reviews`, `push_subscriptions` et `settings`.

Les tables associées aux fonctionnalités importantes (S) seront réalisées après les modules obligatoires.

PostgreSQL assurera notamment :
- Les relations entre les entités.
- Les contraintes d’unicité et d’intégrité.
- La conservation des paiements et de leur historique.
- La traçabilité des décisions et des événements importants.

### 3.2 Redis : données temporaires et traitements

| Données | Utilisation |
|---|---|
| OTP | Codes temporaires et compteurs de tentatives |
| Détection | Conservation temporaire des derniers messages normalisés pour repérer les contacts fractionnés |
| Idempotence des paiements | Verrou temporaire contre les doubles clics |
| Webhooks | Verrou temporaire contre le rejeu d’événements |
| Rate limiting | Compteurs de limitation des tentatives et abus |
| Files Laravel | Traitement des tâches asynchrones |

Les données temporaires conservées dans Redis ne constitueront jamais l’unique preuve d’une opération financière.

Les paiements, les écritures financières et les événements de webhook resteront enregistrés dans PostgreSQL. Les contraintes d’unicité en base constitueront le mécanisme durable de protection contre les doublons et les rejeux.

## 4. Conséquences

### Conséquences positives
- Conservation durable des données métier.
- Respect des contraintes relationnelles.
- Gestion rapide des données temporaires.
- Réduction des risques de doubles paiements et de rejeu de webhooks.
- Séparation entre données métier et données temporaires.

### Conséquences négatives
- Configuration et supervision de deux systèmes.
- Nécessité de gérer les indisponibilités ou pertes éventuelles de données Redis.
- Coordination à maîtriser entre les traitements temporaires et les opérations persistantes.

## 5. Alternatives écartées

Redis seul est écarté parce que les données financières et métier nécessitent une persistance et des contraintes d’intégrité.

PostgreSQL seul n’est pas retenu, car Redis répond aux besoins prévus de cache, de limitation de débit, de verrous temporaires et de files Laravel.

## 6. Références

- Cahier des charges Relais Diaspora, section « Technologies obligatoires ».
- Dictionnaire des données Relais Diaspora, sections « Dictionnaire des données », « Contraintes d’unicité et règles d’intégrité » et « Données gérées dans Redis ».
