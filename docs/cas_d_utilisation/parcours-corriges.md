# Relais Diaspora - parcours corrigés

Corrections par rapport au PDF initial : litige, rejet d'intervenant, avis client vers intervenant (S), variantes par type de demande, chemins alternatifs, journal des rôles. Les ajouts sont marqués **[+]**. Les étapes (S) dépendent des modules F15/F16.

## 1. Parcours du client
1. Inscription / Connexion (consentement)
2. Tableau de bord
3. Choix du type de demande : course, service, maison, construction
4. Formulaire selon le type (voir section 5) **[+]**
5. Récapitulatif
6. Publication de la demande
7. **[+]** Si aucune offre avant le délai : modifier ou annuler la demande
8. Consultation des offres
9. Choix de l'intervenant (offre retenue)
10. Mission attribuée, code de remise donné au client
11. Chat / appel audio
12. Initiation du paiement (OTP)
13. **[+]** Si échec prestataire : le paiement passe à `echec` ; créer une nouvelle tentative avec une nouvelle clé d'idempotence
14. Fonds séquestrés
15. Suivi des étapes et des preuves
16. Livraison, remise du code sur place
17. Confirmation de la réception
18. **[+]** Pendant 72 h : confirmer ou ouvrir un litige (motif)
19. Versement envoyé
20. Clôture et génération du reçu
21. **[+] (S)** Avis du client sur l'intervenant

## 2. Parcours de l'intervenant
1. Inscription / Connexion
2. Ajout de la pièce justificative
3. Attente de validation
4. **[+]** Si rejeté : motif communiqué, dépôt d'une nouvelle pièce
5. Compte validé, tableau de bord
6. Liste des demandes disponibles
7. Consultation des détails (adresse maison masquée)
8. Proposition du prix et du délai
9. Attente du choix du client
10. **[+]** Si non retenu : offre clôturée, retour à la liste
11. Mission attribuée, chat / appel audio
12. Réalisation, déclaration des étapes, photos et reçu
13. Déclaration de livraison
14. Validation du code de remise
15. Confirmation de réception par le client
16. **[+]** Si litige : en attente de la décision du responsable
17. Versement envoyé
18. Confirmation du versement par l'intervenant (corrige "par Koffi")
19. Paiement clôturé

## 3. Parcours du responsable
1. Connexion, tableau de bord
2. **Gestion des intervenants** : liste, détails du compte, valider ou rejeter **avec motif [+]**
3. **Surveillance des alertes** : liste, examen (détection liée), décision (ignorer, avertir, restreindre le compte)
4. **Gestion des litiges** : liste, détails, examen des preuves (étapes, fichiers, messages, paiement), décision versement ou remboursement, enregistrement

## 4. Parcours de l'administrateur
1. Connexion administrateur, tableau de bord
2. **Gestion des utilisateurs** : liste, statut, rôles, attribution ou modification d'un rôle; journal de la modification **[+] (persistance à arbitrer selon le DDD)**
3. **Gestion des paramètres** : seuils de détection, délai de litige (72 h), données initiales

## 5. Variantes par type de demande **[+]**
| Type | Formulaire | Particularités du parcours |
| --- | --- | --- |
| course | lieu, délai, budget, articles (au moins 1) | code de remise à la livraison, reçu d'achat en preuve |
| service | catégorie, rendez-vous | étapes courtes, pas d'articles |
| maison | période début/fin, adresse | adresse révélée seulement après le choix de l'offre |
| construction | devis (FCFA) | (S) paiement par jalons : chaque jalon validé déclenche un paiement |

## 6. Chemins alternatifs **[+]**
| Situation | Comportement proposé |
| --- | --- |
| Aucune offre | notification au client, modification ou annulation |
| Paiement échoué | le paiement passe à `echec` ; une nouvelle tentative crée un paiement avec une nouvelle clé d'idempotence |
| Webhook rejoué ou signature invalide | ignoré (event_id unique), journalisé |
| Code de remise erroné | compteur Redis `code:{mission_id}` (TTL 1 h ou jusqu'à validation); au-delà de 3 essais, alerte au responsable et régénération possible par le client |
| Contact échangé dans le chat | message masqué, detection_log, alerte au responsable |
| Litige après 72 h | refusé |
| Silence du client après 72 h | pas de versement automatique ; paiement maintenu en attente de confirmation |

## 7. Points à trancher
- **Code de remise** : stocké uniquement sous forme de hash. Le client le reçoit une fois à l'attribution ; avant la livraison, il peut demander sa régénération, ce qui invalide immédiatement l'ancien code. Le compteur d'essais est temporaire dans Redis; après plus de 3 essais, une alerte est prévue.
- **Qui saisit le code** : j'ai retenu que le client le remet sur place et que l'intervenant le saisit (cohérent avec "validation du code" côté intervenant).
- **États de `payments`** : le DDD énumère maintenant `initie`, `attente_fonds`, `echec`, `sequestre`, `attente_confirmation`, `versement_envoye`, `cloture`, `litige` et `rembourse`. Le diagramme détaille le flux; le sens de `attente_confirmation` reste à harmoniser avec sa description OpenAPI.
- **Pièces jointes de litige** : le DDD prévoit l'examen des preuves déjà présentes, sans fichier propre au litige; l'OpenAPI expose encore `file_ids` dans `CreateDispute`.
- **Journal d'audit administrateur** : non modélisé dans les 19 tables; décider d'ajouter une table dédiée ou de retirer la promesse de journalisation.
- **Appel audio** : le DDD prévoit un jeton LiveKit éphémère pour les participants de la mission; ni appel ni enregistrement ne sont stockés parmi les 19 tables.
- **Reçu final** : généré à la volée depuis `payments` et `ledger_entries`, sans table.
