# Frontend — Relais Diaspora

Le frontend est une maquette interactive mobile-first de Relais Diaspora, construite avec React, TypeScript et Vite. Elle présente les principaux parcours des quatre rôles de la plateforme : client, intervenant, responsable et administrateur.

> [!IMPORTANT]
> L'interface est actuellement une démonstration autonome. Les écrans affichent des profils, demandes, messages et transactions fictifs, et leurs changements d'état restent en mémoire dans le navigateur. Ils ne créent pas de données Laravel et ne déclenchent ni paiement, ni appel, ni envoi de message réel. Le contrat API cible est décrit dans [../docs/openapi.yaml](../docs/openapi.yaml), mais la plupart de ses routes ne sont pas encore implémentées dans le backend.

## Démarrer

### Prérequis

- Node.js 24 (version utilisée par la CI et l'image Docker).
- npm, fourni avec Node.js.

Depuis la racine du dépôt, installez les dépendances et démarrez Vite :

```powershell
Set-Location frontend
npm ci
npm run dev
```

Ouvrez l'adresse indiquée par Vite, généralement `http://localhost:5173`. Pour lancer directement depuis la racine, les scripts `npm run dev`, `npm run build` et `npm run check` du dépôt délèguent leurs tâches au frontend.

## Parcours de démonstration

### Accès et choix de rôle

- L'écran d'accès permet de passer entre connexion et création de compte Client/Intervenant.
- Les formulaires ne vérifient pas de compte côté serveur. Les soumettre ouvre l'écran OTP de démonstration.
- Le code `123456` valide l'OTP. Le code expire après cinq minutes, le renvoi est disponible après le compte à rebours et trois erreurs bloquent temporairement la saisie.
- Le bouton « Continuer sans code (démo) » permet d'ouvrir l'espace choisi sans vérification.
- « Accéder aux espaces de démonstration » permet de prévisualiser directement les espaces Client, Intervenant, Responsable et Administrateur.

Ces mécanismes servent à parcourir la maquette : ils ne constituent pas une authentification ni une protection d'accès.

### Espace client

Le parcours client illustre la création d'une demande de courses, services, maison vide ou construction, avec formulaire et écran récapitulatif. Il se poursuit par la consultation et la comparaison d'offres, le choix d'un intervenant, puis le suivi de mission.

Les autres écrans présentent une conversation, un appel audio fictif, des preuves et reçus d'exemple, un code de remise et les étapes d'un paiement séquestré simulé. Le code de remise de démonstration est `482916`. Le bouton de paiement ne transfère aucun argent.

### Espace intervenant

L'intervenant peut parcourir des demandes fictives, afficher leur détail et soumettre une proposition de prix, de délai et de message. Le parcours montre aussi un dossier de vérification, une mission attribuée, son suivi, l'ajout de preuves, le code de remise, le paiement et un historique filtrable.

Le téléversement de justificatif ou de photo ne transmet pas de fichier au serveur. Pour parcourir les états de remise, utilisez le code `482916`; la confirmation de versement utilise l'OTP fictif `654321` après confirmation de la remise par le client.

### Espace responsable

Les écrans de modération illustrent le filtrage des dossiers d'intervenants, l'examen d'alertes liées aux coordonnées et le traitement de litiges. Les actions de validation, de restriction, de classement ou d'arbitrage affichent un retour de démonstration et ne sont pas persistées.

### Espace administrateur

Les écrans d'administration présentent une recherche dans des utilisateurs fictifs, l'attribution de rôles, des paramètres de détection des coordonnées et de délais de litige, ainsi qu'un écran de données initiales. L'enregistrement de paramètres, le changement de rôle et la réinitialisation ne modifient aucune donnée serveur.

### Écrans communs

Les espaces Client et Intervenant partagent une boîte de réception, un profil, des préférences de notifications, une page de confidentialité, une aide et un écran « Mode hors connexion ». Les réglages de notification restent locaux. L'écran hors connexion explique les fonctionnalités envisagées, mais la synchronisation des missions et des preuves n'est pas implémentée.

## Protection des coordonnées dans la démonstration

Le module `src/lib/contact-filter.ts` masque localement les numéros de téléphone, adresses e-mail et liens détectés dans les messages et propositions. Le filtre améliore la démonstration de l'interface, mais il s'exécute dans le navigateur : il ne garantit pas la protection des échanges et peut être contourné. Le backend devra refaire cette validation avant d'enregistrer ou de diffuser un message, et appliquer ses propres règles de sécurité.

## Organisation du code

```text
frontend/
├── index.html                    # Document HTML et métadonnées de l'application
├── vite.config.js                # Vite, React, Tailwind et configuration PWA
├── vitest.config.ts              # Configuration des tests
└── src/
    ├── main.tsx                  # Montage React et point d'entrée actif
    ├── App.tsx                   # Rôle, écran courant, navigation et états partagés
    ├── app-model.ts              # Types des rôles et écrans
    ├── App.css / index.css       # Styles de l'application et styles globaux
    ├── pages/
    │   ├── AuthScreen.tsx        # Connexion, création de compte et OTP fictif
    │   ├── ClientScreens.tsx     # Demandes, offres, mission, paiement et preuves
    │   ├── ProviderScreens.tsx   # Dossier, propositions et mission intervenant
    │   ├── ModeratorScreens.tsx  # Validation, alertes et litiges
    │   ├── AdminScreens.tsx      # Utilisateurs, rôles, paramètres et données
    │   └── CommonScreens.tsx     # Messages, profil, notifications et confidentialité
    ├── components/
    │   ├── ui.tsx                # Composants d'interface et navigation par rôle
    │   ├── DigitCodeInput.tsx    # Saisie d'un code à six chiffres
    │   └── CallScreen.tsx        # Écran d'appel illustratif
    ├── api/
    │   ├── client.ts             # Client Axios et jeton Bearer
    │   ├── requests.ts           # Fonctions typées de demandes et d'offres
    │   └── types.ts              # Types alignés sur le contrat API cible
    ├── lib/contact-filter.ts      # Masquage local des coordonnées
    └── tests/                    # Tests Vitest
```

L'application active démarre dans `main.tsx`, qui monte `App.tsx`. La navigation de démonstration est gérée par l'état React (`AppScreen`) et les vues par rôle; elle n'utilise pas actuellement les routes de React Router. Les données affichées sont définies dans les écrans et ne sont pas chargées depuis une base de données.

## Relier le frontend à l'API Laravel

Le client Axios de `src/api/client.ts` lit `VITE_API_BASE_URL` et utilise `/api/v1` par défaut. `src/api/requests.ts` expose `listRequests`, `createRequest`, `listOffers` et `createOffer`; ces fonctions suivent le contrat OpenAPI, mais ne sont pas encore raccordées aux écrans de démonstration.

### Avec Docker

Le navigateur appelle l'origine du site sous `/api/v1`. Nginx transmet les chemins `/api` à Laravel : il n'est pas nécessaire d'exposer le nom de service Docker `backend` au navigateur. Pour le lancement complet et les ports utilisés, consultez le [README global](../README.md).

### Avec Vite et Laravel lancés séparément

Le serveur Vite n'a pas de proxy API configuré. Pour appeler Laravel depuis le navigateur, indiquez une URL complète et autorisez l'origine Vite (`http://localhost:5173`) dans la configuration CORS du backend :

```powershell
Set-Location frontend
$env:VITE_API_BASE_URL = "http://127.0.0.1:8000/api/v1"
npm run dev
```

Redémarrez Vite après toute modification de variable d'environnement. Les variables `VITE_*` sont incorporées au code client et donc visibles par les utilisateurs : n'y placez ni clé privée ni secret. En alternative, configurez un proxy de développement Vite vers Laravel et gardez le chemin relatif `/api/v1`.

Avant d'appeler une opération depuis un écran :

1. Vérifiez la méthode, le chemin, le schéma de réponse et l'authentification dans [../docs/openapi.yaml](../docs/openapi.yaml).
2. Vérifiez que cette route existe effectivement dans Laravel. Actuellement, `backend/routes/api.php` ne contient que `GET /api/user`, protégé par Sanctum; les routes métier `/api/v1` restent à développer.
3. Implémentez route, validation, autorisation et tests backend, puis connectez l'écran à la fonction API correspondante.
4. Gérez explicitement chargement, erreur, validation et résultat vide. Le client Axios ne masque pas les erreurs HTTP.
5. Pour une route utilisant un jeton Bearer, configurez-le avec `setApiAccessToken(token)`. Le parcours OTP de démonstration ne fournit pas de jeton Laravel.
6. Conservez côté serveur les contrôles de confidentialité, d'accès et de paiement : les protections locales de la maquette ne les remplacent pas.

Consultez le [README backend](../backend/README.md) pour le démarrage de Laravel et le [README global](../README.md) pour la vue d'ensemble des services.

## PWA et Docker

Vite est configuré avec `vite-plugin-pwa` et l'enregistrement automatique du service worker. Le manifeste décrit l'application installable. Cette configuration ne met pas en place la synchronisation hors ligne des données métier; l'écran « Mode hors connexion » est une vue de démonstration.

Pour construire l'image frontend et la servir via Nginx avec la pile complète :

```powershell
Set-Location ..
docker compose up --build
```

## Commandes et vérifications

À exécuter depuis `frontend/` :

| Commande | Fonction |
|---|---|
| `npm run dev` | Démarre le serveur de développement Vite |
| `npm run lint` | Vérifie le code avec ESLint |
| `npm run typecheck` | Vérifie les types avec TypeScript |
| `npm test` | Lance Vitest en mode interactif |
| `npm run test:run` | Exécute Vitest une fois |
| `npm run build` | Vérifie les types et construit `dist/` |
| `npm run preview` | Sert localement le build pour inspection |
| `npm run check` | Enchaîne lint, vérification des types, tests et build |

Avant de soumettre une modification, lancez :

```powershell
npm run check
```

Les tests actuels vérifient notamment le masquage local des coordonnées. Ajoutez des tests ciblés pour chaque nouveau comportement interactif ou raccordement API.
