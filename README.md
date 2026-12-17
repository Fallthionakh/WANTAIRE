# WANTAIRE

Plateforme où chacun déclare ses biens et services pour les **vendre, échanger, offrir, prêter ou louer**.

- Visiteurs : parcourir le catalogue, filtrer, voir les fiches et les profils publics, contacter le dépositaire, créer un compte.
- Membres : profil, déclaration en 3 étapes (destinée, description et prix, photos), gestion de leurs annonces, **gestion de stock** avec historique des mouvements (entrée, sortie, prêt, location, retours, inventaire), messagerie en temps réel.

## Technique

- React + TypeScript + Vite + Tailwind CSS
- Supabase : authentification, base Postgres avec sécurité par lignes (RLS), stockage des photos, temps réel
- Le stock est mis à jour automatiquement par la base à chaque mouvement ; une annonce passe « Indisponible » quand son stock tombe à 0.

## Installation

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, exécutez `supabase/migrations/0001_init.sql`, puis (facultatif) `supabase/seed.sql` pour des annonces de démonstration.
3. Dans **Authentication > URL Configuration**, indiquez l'URL du site (ex. `http://localhost:5173` en local, puis l'URL de production).
4. Copiez `.env.example` en `.env` et renseignez l'URL du projet et la clé publique (Project Settings > API).
5. Lancez :

```bash
npm install
npm run dev
```

## Déploiement

Le site est statique (`npm run build` produit `dist/`). Il se déploie tel quel sur Vercel, Netlify ou Cloudflare Pages en ajoutant les deux variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. Les fichiers `vercel.json` et `public/_redirects` gèrent les routes de l'application.
