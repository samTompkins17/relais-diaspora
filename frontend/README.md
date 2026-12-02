# Guide Frontend — Relais Diaspora

Bienvenue sur le frontend de **Relais Diaspora** !  
Ce guide est conçu pour te permettre de démarrer sereinement, comprendre comment fonctionne le projet et éviter les pièges courants.

---

## 1. C'est quoi ce projet ?

**Relais Diaspora** est une **PWA** (Progressive Web App — un site web installable sur téléphone qui fonctionne même avec une connexion instable) construite avec **React 19** et **Vite**.

L'interface s'adresse principalement à des utilisateurs sur **téléphone** (`mobile-first`, en **français**) et communique avec le backend Laravel via une API REST (`/api/v1`).

> [!TIP]
> Tu n'as pas besoin de deviner les routes ou les données attendues par le backend : tout est décrit dans le contrat d'API [docs/openapi.yaml](../docs/openapi.yaml).

---

## 2. Prérequis sur ta machine

Avant de commencer, vérifie que tu as installé **Node.js 24 LTS** (qui inclut `npm`).  
Ouvre un terminal (PowerShell, Git Bash ou le terminal intégré de VS Code) et tape :

```bash
node -v
npm -v
```

- `node -v` doit afficher `v24.x.x`.
- Si tu veux lancer toute la plateforme (backend, base de données, WAF, etc.) sans installer PHP ni PostgreSQL, installe aussi **Docker Desktop**.

---

## 3. Démarrer en 3 commandes

Place-toi dans le dossier `frontend/` :

```bash
cd frontend
npm ci
npm run dev
```

Puis ouvre ton navigateur à l'adresse affichée dans le terminal (en général **`http://localhost:5173`**).  
À chaque fois que tu modifies un fichier dans `src/`, la page se recharge automatiquement (**HMR**).

> [!NOTE]
> Utilise `npm ci` la première fois (ou après un `git pull` qui modifie `package-lock.json`) pour installer exactement les mêmes versions que la CI. Utilise `npm install <nom-du-paquet>` uniquement quand tu veux ajouter une nouvelle librairie.

---

## 4. Toutes les commandes utiles (`package.json`)

Toutes ces commandes doivent être lancées depuis le dossier `frontend/` :

| Commande | À quoi elle sert | Quand l'utiliser |
|---|---|---|
| `npm run dev` | Lance le serveur de développement Vite | Pendant que tu codes |
| `npm run lint` | Vérifie la qualité du code (ESLint sur `.js`, `.jsx`, `.ts`, `.tsx`) | Régulièrement |
| `npm run typecheck` | Vérifie les types TypeScript (`tsc --noEmit`) | Régulièrement |
| `npm test` | Lance Vitest en mode interactif (se relance à chaque sauvegarde) | Quand tu écris des tests |
| `npm run test:run` | Lance tous les tests une seule fois et s'arrête | Avant de commit |
| `npm run build` | Compile l'application pour la production dans `dist/` | Pour vérifier que le build passe |
| `npm run check` | Lance **dans l'ordre** : `lint` + `typecheck` + `test:run` + `build` | **Obligatoire avant chaque commit / push** |

Si `npm run check` passe sans erreur rouge sur ton PC, le job Frontend sur GitHub Actions passera aussi !

---

## 5. Organisation des dossiers dans `frontend/`

```text
frontend/
├── index.html               # Page HTML racine (langue "fr", titre, balises PWA)
├── package.json             # Dépendances et scripts npm
├── tsconfig.json            # Configuration TypeScript (déjà prête)
├── eslint.config.js         # Règles ESLint (JS/JSX + TypeScript + React)
├── vite.config.js           # Configuration Vite
├── vitest.config.ts         # Configuration des tests Vitest
├── public/                  # Fichiers statiques servis tels quels (icônes, favicon...)
└── src/
    ├── main.jsx             # Point d'entrée qui monte React dans #root
    ├── App.jsx              # Composant principal de l'application
    ├── index.css            # Styles globaux
    ├── App.css              # Styles de App
    ├── assets/              # Images et SVG importés dans le code
    └── tests/               # Tests unitaires et composants (*.test.ts / *.test.tsx / *.test.jsx)
        └── example.test.ts  # Premier exemple de test Vitest
```

> [!IMPORTANT]
> Les fichiers de configuration à la racine (`tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `vite.config.js`) sont déjà configurés pour accepter à la fois du **JavaScript (`.js`/`.jsx`)** et du **TypeScript (`.ts`/`.tsx`)**. Pour les nouveaux fichiers, privilégie `.ts` et `.tsx` (comme demandé dans le cahier des charges).

---

## 6. Lancer le backend en parallèle

Tu as deux façons de tester tes appels API :

### Option A — Tout lancer avec Docker (recommandé, 1 seule commande)
Depuis la **racine du dépôt** (`relais-diaspora/`) :

```bash
docker compose up
```

Ensuite :
- L'application complète (PWA + API `/api/v1`) est accessible sur **`http://localhost`** (derrière le WAF et Nginx).
- LiveKit (appels audio) tourne sur **`ws://localhost:7880`**.

### Option B — Frontend seul contre Laravel local
Si ton binôme fait tourner Laravel localement sur `http://127.0.0.1:8000` (`php artisan serve`), l'API répond sur **`http://localhost:8000/api/v1`**.

---

## 7. Comment lire l'API et respecter les règles métier

Avant de coder un écran, regarde toujours la route correspondante dans **[docs/openapi.yaml](../docs/openapi.yaml)** (tu peux l'ouvrir avec l'extension *Swagger Viewer* ou *OpenAPI* dans VS Code).

Voici les règles importantes côté frontend pour éviter les bugs :

1. **Authentification (Sanctum)** :
   - `POST /api/v1/auth/register` et `POST /api/v1/auth/login` retournent un `token` (`Bearer`).
   - Envoie ce jeton dans l'en-tête HTTP `Authorization: Bearer <token>` pour toutes les requêtes protégées.
   - À l'inscription, `consent` doit être explicitement coché (`true`).
2. **Confidentialité stricte (zéro contact visible)** :
   - N'affiche **jamais** de numéro de téléphone ou d'e-mail d'un autre utilisateur : affiche uniquement son **`pseudonym`**.
   - Pour une demande de type **`maison`**, le champ `address` est `null` tant qu'une offre n'a pas été acceptée : gère ce cas proprement dans l'interface.
3. **Montants en FCFA (`XOF`)** :
   - Tous les prix, budgets et devis sont des **nombres entiers** (`integer`), sans virgule ni centimes.
4. **Les 4 types de demandes** (`POST /api/v1/requests`) :
   - `course` : `location`, `deadline`, `budget_max`, et au moins 1 article dans `items` (`label`, `quantity`).
   - `service` : `category`, `appointment_at`.
   - `maison` : `start_date`, `end_date`, `address`.
   - `construction` : `quote_amount` (entier > 0).
5. **Code de remise affiché une seule fois** :
   - Quand le client accepte une offre (`POST /api/v1/offers/{id}/accept`), la réponse contient `delivery_code`. Affiche-le bien en évidence au client (il n'est pas réaffiché plus tard car seul son hash est stocké en base).
6. **Paiement & Idempotence** :
   - Sur `POST /api/v1/payments`, envoie obligatoirement un en-tête `Idempotency-Key` unique (par exemple `crypto.randomUUID()`), généré **une seule fois** par tentative de paiement, et désactive le bouton pendant l'envoi pour éviter les doubles clics.
   - Ensuite, affiche l'écran de saisie du code OTP (`POST /api/v1/payments/{id}/verify-otp`).
7. **Messagerie & Appels audio** :
   - Envoie toujours les messages via `POST /api/v1/missions/{id}/messages` (jamais directement par WebSocket) afin que le backend filtre les coordonnées. Préviens l'utilisateur avant son premier message que le partage de contacts est bloqué.
   - Le micro et l'installation PWA nécessitent `localhost` ou `HTTPS` dans le navigateur.

---

## 8. Bonnes pratiques Git & dépannage rapide

### Avant chaque `git commit` / `git push`
1. Lance **`npm run check`** dans `frontend/` et vérifie qu'il n'y a **aucune erreur**.
2. Vérifie que tu ne commites **jamais** de fichier `.env` ou de clé secrète (un outil automatique **Gitleaks** bloque les secrets dans la CI).
3. Évite de laisser des `console.log` de debug ou des variables inutilisées (ESLint et TypeScript les signaleront).

### Erreurs fréquentes et solutions
- **`npm run lint` échoue sur une variable inutilisée ou un import mort** : supprime la variable/import ou préfixe-la par `_` uniquement si elle est imposée par une signature.
- **`npm run typecheck` échoue** : lis le numéro de ligne indiqué par `tsc --noEmit` ; vérifie que tu gères bien les valeurs qui peuvent être `null` ou `undefined` (ex. `request.address ?? "Masquée avant attribution"`).
- **`401 Unauthorized` sur un appel API** : le token Sanctum est absent, expiré ou mal formaté dans l'en-tête `Authorization: Bearer ...`.
- **`403 Forbidden` bloqué par le WAF ou le backend** : soit l'utilisateur n'a pas le bon rôle/accès à cette ressource, soit une chaîne dans le formulaire ressemble à une injection SQL/XSS.
- **`422 Unprocessable Entity`** : un champ obligatoire manque ou n'a pas le bon format ; lis `response.errors` (format Laravel standard) pour afficher les messages sous chaque champ du formulaire.
