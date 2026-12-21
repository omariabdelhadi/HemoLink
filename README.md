# HemoLink · Le Waze du sang

**Prototype interactif de coordination transfusionnelle** pour visualiser les stocks, suivre les poches et simuler une demande urgente.

![Illustration de l’interface de coordination](docs/dashboard.svg)

## Démarrage

Node.js 20 ou supérieur est nécessaire. Depuis ce dossier :

```bash
npm start
```

Ouvrir http://localhost:3000. Aucun paquet externe à installer. Les événements sont conservés dans `data/events.jsonl`, créé au premier démarrage. Le port peut être changé avec la variable `PORT`.

```bash
npm test
```

## Parcours de démonstration

1. **Vue d’ensemble** affiche les stocks et alertes calculés depuis le journal.
2. **Code Rouge** crée une demande et réserve une poche du même groupe et produit, en privilégiant le site demandé puis la date de péremption.
3. **Demandes** permet de faire avancer la préparation, l’expédition et la livraison.
4. **Chaîne du froid** simule une mesure hors seuil et met les poches du réfrigérateur en quarantaine.
5. **Traçabilité** reconstruit une projection à une date passée.

## Architecture actuelle

```mermaid
flowchart LR
  UI[Interface web] --> API[API Node.js]
  API --> E[Journal JSONL append-only]
  E --> P[Projection en mémoire]
  P --> API
  I[Simulateur capteur] --> API
```

Le domaine est séparé dans `domain.js`. Le serveur expose `GET /api/state`, `POST /api/orders`, `POST /api/advance` et `POST /api/sensor`. Le paramètre ISO `at` de state permet le rejeu temporel.

## Périmètre et limites

Les données sont synthétiques. Ce prototype local utilise un journal fichier et des projections en mémoire. Il ne contient pas Axon Server, Kafka Streams, Keycloak, OR-Tools ou un modèle entraîné. Le capteur est simulé et la quarantaine abandonne les réservations activées. La réorientation automatique reste à développer. La livraison marque la poche comme transfusée pour les besoins de la démo.

La sélection par groupe identique est une simplification pédagogique. Elle ne constitue pas une validation de compatibilité clinique. Aucun usage médical réel n’est prévu.

## Suite proposée

- Extraire Customer, Inventory, Order et Analytics en services avec Axon et Kafka.
- Ajouter une saga de compensation, une vraie gestion des distances et des règles cliniques validées.
- Évaluer prévisions et transferts sur des données autorisées contre une baseline naïve.
- Ajouter authentification, observabilité, tests de charge et déploiement conteneurisé.
- Valider l’hypothèse des stocks en silos par un entretien réel. Aucun entretien n’a encore été réalisé.
- Étudier la protection des données et les obligations de la loi 09-08 avec un spécialiste. Le crypto-shredding seul ne garantit pas la conformité.

## Organisation

| Chemin | Rôle |
|---|---|
| `server.js` | API et persistance des événements |
| `domain.js` | Projection et sélection de stock |
| `public/` | Interface web |
| `test/` | Tests du domaine |
| `docs/` | Illustration de l’interface |
