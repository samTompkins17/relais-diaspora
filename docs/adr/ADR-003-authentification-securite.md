# ADR-003 — Authentification et sécurisation des accès

- **Projet :** Relais Diaspora
- **Date :** 01/12/2026
- **Catégorie :** Sécurité applicative et infrastructure

## 1. Contexte

Relais Diaspora manipule des informations personnelles et financières. La plateforme doit empêcher les utilisateurs de consulter les données privées d’autres utilisateurs.

Elle comporte quatre rôles : Client, Intervenant, Responsable et Administrateur.

Les coordonnées personnelles ne doivent jamais être exposées aux autres utilisateurs. Les accès aux demandes, aux missions, aux fichiers et aux paiements doivent être contrôlés selon le rôle et les droits sur chaque ressource.

Le système doit également protéger les communications, les fichiers, les paiements et les interfaces exposées sur Internet.

## 2. Options envisagées

| Option | Avantages | Inconvénients |
|---|---|---|
| Authentification développée entièrement à la main | Contrôle complet du mécanisme | Risque d’erreurs et charge de développement supplémentaire |
| Laravel Sanctum | Intégration native avec Laravel et gestion des jetons | Nécessite une configuration rigoureuse des autorisations |
| Service externe d’authentification | Fonctionnalités avancées | Dépendance supplémentaire et solution non retenue par le cahier des charges |

## 3. Décision retenue

Nous adoptons **Laravel Sanctum pour l’authentification de l’API et la gestion des jetons d’accès**.

La sécurité sera organisée autour des principes suivants.

### 3.1 Authentification
- Les mots de passe seront stockés sous forme hachée.
- Les jetons d’accès seront révocables.
- Les codes OTP seront simulés dans le cadre du projet.
- Les mécanismes d’authentification seront gérés côté serveur.

### 3.2 Autorisation

Les droits seront contrôlés selon deux niveaux :
- Le rôle de l’utilisateur ;
- Son droit d’accès à la ressource concernée.

Un client ne pourra consulter que les demandes et missions auxquelles il est autorisé à accéder. Un intervenant ne pourra modifier que les éléments relevant de ses missions.

Les tests automatisés devront vérifier les accès interdits.

### 3.3 Protection des communications et des entrées
- Validation des données côté serveur.
- Protection contre les injections SQL, les attaques XSS et CSRF.
- Limitation des tentatives sur la connexion, l’OTP, le chat et le paiement.
- Contrôle du type et de la taille des fichiers.
- Suppression des métadonnées des photos.
- Gestion des secrets par variables d’environnement.
- Analyse des dépôts avec Gitleaks.

### 3.4 Signature des webhooks du simulateur de paiement

Les webhooks du simulateur utilisent HMAC-SHA256. La signature est l'hexadécimal
minuscule de `HMAC-SHA256(secret, timestamp + "." + raw_body)` et est transmise
dans `X-Webhook-Signature` sous la forme `sha256=<signature>`. `timestamp` est
l'horodatage Unix en secondes transmis dans `X-Webhook-Timestamp`. Le serveur
rejette les signatures dont l'horodatage diffère de plus de 300 secondes et
compare les signatures en temps constant. Le secret provient de la configuration
de déploiement, jamais du dépôt ni du corps de la requête.

Les événements sont dédupliqués par `event_id` ; un rejeu valide renvoie une
réponse de succès sans répéter les effets métier.

### 3.5 Sécurisation de l’infrastructure

L’application sera déployée dans trois réseaux Docker distincts :

| Réseau | Composants | Exposition |
|---|---|---|
| EDGE | WAF, Nginx, LiveKit | Points d’entrée contrôlés |
| APP | API Laravel, Reverb, Workers, simulateur de paiement | Réseau privé |
| DATA | PostgreSQL, Redis | Réseau interne, aucun port publié |

Le WAF utilisera ModSecurity avec OWASP CRS. Il démarrera en mode `DetectionOnly` à J2, puis passera en mode blocage à J7, avec le niveau de paranoïa 1.

LiveKit sera accessible pour les appels audio et sera hors du WAF, conformément au schéma d’architecture du cahier des charges.

Le WAF ne remplace pas la validation côté serveur : il n’inspecte ni les messages échangés dans un WebSocket déjà ouvert ni les flux audio WebRTC.

## 4. Conséquences

### Conséquences positives
- Authentification centralisée.
- Contrôle des accès par rôle et par ressource.
- Réduction des risques d’exposition des données personnelles.
- Protection des services internes contre les accès directs depuis Internet.
- Traçabilité et possibilité de tester les restrictions d’accès.

### Conséquences négatives
- Nécessité de définir précisément les autorisations.
- Configuration supplémentaire du WAF et des réseaux Docker.
- Tests de sécurité indispensables pour éviter les faux blocages et les accès non autorisés.
- Le WAF ne protège pas à lui seul les communications WebSocket et WebRTC.

## 5. Alternatives écartées

Une authentification entièrement développée manuellement est écartée afin de ne pas réimplémenter des mécanismes sensibles déjà fournis par Laravel.

Un service externe d’authentification n’est pas retenu, car le cahier des charges impose Laravel Sanctum et une API maîtrisée par l’équipe.

## 6. Références

- Cahier des charges Relais Diaspora, sections « Technologies obligatoires » et « Architecture système et sécurité ».
- Dictionnaire des données Relais Diaspora, notamment les données utilisateurs et les tables techniques.
