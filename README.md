# MON BUDGET — Application personnelle de gestion des dépenses

Application web & mobile (PWA) sobre et professionnelle pour gérer son budget quotidien, ses dépenses par période et son épargne, avec synchronisation cloud **Firebase (Auth + Firestore hors-ligne)** et sauvegarde locale **IndexedDB**.

## Démarrage rapide

```bash
npm install
npm run dev
```

## Activer la sauvegarde en ligne Firebase (recommandé)

Vos données restent synchronisées en ligne et accessibles depuis n'importe quel téléphone ou ordinateur en cas de perte d'appareil :

1. Rendez-vous sur [Firebase Console](https://console.firebase.google.com) et créez un projet gratuit.
2. Dans **Authentication → Sign-in method**, activez **Google** et **Adresse e-mail / Mot de passe**.
3. Dans **Firestore Database**, créez une base de données en mode production, puis collez les règles contenues dans `firestore.rules`.
4. Dans **Paramètres du projet → Vos applications**, ajoutez une application Web et copiez les clés dans un fichier `.env` à la racine (voir `.env.example`).
5. Redémarrez `npm run dev` : l'écran de connexion sécurisée s'active automatiquement.

*(Sans fichier `.env`, l'application fonctionne immédiatement en mode local IndexedDB avec export/import JSON et CSV.)*

## Tests et build

```bash
npm test
npm run build
```
