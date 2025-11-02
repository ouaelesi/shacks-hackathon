EXTENSION VERIFICATION - README

Prérequis
--------
- Node.js (pour lancer le serveur de test local)
- Chrome (ou Chromium) en mode développeur pour charger l'extension non empaquetée


Installation & test
-------------------
1) Installer les dépendances et lancer le serveur de test :
   - Ouvrir un terminal dans le dossier 'extension-verification'
   - Exécuter :
       npm install express cors
       node server.js
   - Le serveur de test écoutera sur http://localhost:3000

2) Charger l'extension dans Chrome :
   - Ouvrir chrome://extensions
   - Activer 'Mode développeur'
   - Cliquer sur 'Charger l'extension non empaquetée'
   - Sélectionner le dossier 'extension-verification'

3) Utilisation :
   - Cliquer sur l'icône de l'extension (titre: "Choix d'action")
   - Choisir 'Vérification' dans le premier menu et remplir la catégorie + info -> Valider
     -> Ceci appellera GET http://localhost:3000/verifier?...
   - Choisir 'Ajout d'une fraude' dans le premier menu et remplir la catégorie + info + raison -> Valider
     -> Ceci appellera POST http://localhost:3000/ajouter

Remarques
--------
- Le serveur fourni est une simulation (règles factices) pour tester le fonctionnement.
- Pour connecter ta vraie API, remplace les URLs dans background.js (http://localhost:3000/...) par ton domaine.
- Si ton API nécessite une clé à l'avenir, on pourra implémenter un stockage sécurisé via chrome.storage ou demander la clé à l'utilisateur.

Bonne expérimentation !
