# Relais Diaspora; Parcours métier

Ce document décrit les parcours fonctionnels visés et les branches alternatives. Il ne remplace pas les routes et règles effectivement implémentées : vérifier `backend/routes/api.php`, `php artisan route:list --path=api` et les tests avant de considérer un scénario disponible.

## 1. Parcours du client

1. Inscription, puis connexion avec OTP.
2. Consultation du tableau de bord.
3. Choix du type de demande : course, service, maison ou construction.
4. Saisie des informations, récapitulatif et publication.
5. Consultation des offres et sélection d’un intervenant.
6. Création de la mission et attribution du code de remise.
7. Échange par messagerie ou demande d’un jeton d’appel.
8. Initiation du paiement simulé et validation OTP.
9. Suivi des étapes et preuves de réalisation.
10. Livraison et remise du code.
11. Confirmation de réception ou ouverture d’un litige dans le délai configuré.
12. Clôture ou remboursement selon la décision; génération du reçu selon l’état de paiement.
13. Dépôt d’un avis si le parcours et l’éligibilité le permettent.

## 2. Parcours de l’intervenant

1. Inscription et connexion.
2. Dépôt d’une pièce justificative et attente de décision.
3. Correction du dossier si rejeté, puis nouvelle soumission selon les règles backend.
4. Consultation des demandes auxquelles l’intervenant peut accéder.
5. Création d’une offre et attente de sélection par le client.
6. Réalisation de la mission, déclaration des étapes et ajout éventuel de preuves.
7. Livraison et validation du code de remise.
8. Confirmation de la réception du versement lorsque le paiement est dans l’état attendu.

## 3. Parcours du responsable

1. Connexion et consultation du tableau de bord de modération.
2. Examen et décision sur les dossiers des intervenants.
3. Examen des alertes de modération et de leur contexte accessible.
4. Consultation des missions et des litiges.
5. Examen des preuves, puis résolution du litige selon les actions autorisées.

## 4. Parcours de l’administrateur

1. Connexion avec un compte autorisé.
2. Consultation et mise à jour des comptes selon les transitions permises.
3. Consultation ou modification des réglages exposés par le catalogue backend.
4. Consultation du journal d’audit disponible.

## 5. Variantes par type de demande

| Type | Données principales | Particularités attendues |
|---|---|---|
| Course | Lieu, délai, budget, articles | Preuves et code de remise |
| Service | Catégorie et rendez-vous | Étapes adaptées au service |
| Maison | Période et adresse | Accès à l’adresse contrôlé après attribution |
| Construction | Devis et travaux | Le paiement par jalons reste à confirmer selon les routes disponibles |

## 6. Chemins alternatifs

| Situation | Comportement attendu |
|---|---|
| Aucune offre | Le client peut modifier ou annuler selon l’état de la demande |
| Paiement échoué | Une nouvelle tentative utilise une clé d’idempotence adaptée |
| Webhook invalide ou rejoué | Signature vérifiée et événement dédupliqué |
| Code de remise erroné | Réponse d’erreur sans révéler le code attendu; limites selon la configuration serveur |
| Message contenant des coordonnées | Filtrage et alerte selon les règles de détection actives |
| Litige | Création seulement dans les états et délais autorisés par le service métier |
| Silence d’une partie | Aucun versement automatique ne doit être supposé sans règle backend dédiée |

## 7. Éléments à vérifier avant toute évolution

- Le contrat OpenAPI, les routes Laravel et les tests peuvent diverger; synchroniser ces trois sources.
- Le délai de litige est configuré côté backend; éviter de figer 72 heures dans l’interface sans lire le réglage.
- Les parcours de paiement sont simulés, sans prestataire réel.
- Le schéma est défini par les migrations Laravel; les diagrammes de conception ne garantissent pas qu’une table ou une fonctionnalité est actuellement présente.
- Les notifications, événements Reverb, états offline et appel LiveKit doivent être vérifiés dans leur environnement réel, pas seulement depuis les écrans.
