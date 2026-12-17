# WANTAIRE

Plateforme où chacun déclare ses biens et services pour les **vendre, échanger, offrir, prêter ou louer**.

- **Visiteurs** : parcourir le catalogue, rechercher et filtrer (destinée, catégorie, type, ville, prix, état, disponibilité), voir les fiches et les profils publics, contacter le dépositaire sans créer de compte, s'inscrire.
- **Membres** : profil avec photo, déclaration en 3 étapes (destinée, description et prix selon la destinée, photos), gestion des annonces (modifier, dupliquer, changer le statut, archiver, supprimer), **gestion de stock** avec historique des mouvements (entrée, sortie, prêt, location, retours, inventaire) et alertes de stock faible, messagerie en temps réel.

## Technique

- React + TypeScript + Vite + Tailwind CSS
- Firebase (formule gratuite Spark) : Authentication (email + mot de passe), Cloud Firestore, Hosting
- Les photos sont compressées dans le navigateur et stockées dans Firestore : Cloud Storage n'est pas nécessaire (il exige la formule payante Blaze).
- Sécurité : `firestore.rules` (seul le dépositaire modifie ses annonces et son stock, un visiteur ne peut écrire que son premier message, etc.). Les règles sont testées par `tests/rules.test.mjs`.

## Mise en place de Firebase

1. Sur [console.firebase.google.com](https://console.firebase.google.com), créez un projet (Google Analytics facultatif).
2. **Authentication** > Commencer > activez **Adresse e-mail/Mot de passe**.
3. **Firestore Database** > Créer une base de données > emplacement `eur3` (Europe) > mode production.
4. **Paramètres du projet** > Vos applications > ajoutez une application **Web** (`</>`), puis copiez la configuration dans un fichier `.env` (voir `.env.example`).
5. Déployez les règles et le site :

```bash
npm install
npx firebase login
npx firebase use --add        # choisissez votre projet
npm run deploy                # règles Firestore + site sur https://<projet>.web.app
```

## Développement local

```bash
npm install
npm run emulators             # dans un terminal (Java 21+ requis)
echo "VITE_USE_EMULATORS=1" > .env.local
npm run dev                   # http://localhost:5173
npm run test:rules            # vérifie les règles de sécurité
```
