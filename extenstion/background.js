// background.js - gère les appels à l'API de test (localhost:3000)

// Fonction de vérification via API (GET)
async function getDataFromAPI(categorie, sousCategorie, infoText) {
  try {
    const url = `http://localhost:3000/v1/lookup?type=${encodeURIComponent(categorie)}&sub=${encodeURIComponent(sousCategorie)}&info=${encodeURIComponent(infoText)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json' , 
        
      }
    });
    if (!response.ok) {
      throw new Error('Erreur API : ' + response.status);
    }
    const data = await response.json();
    console.log('Données reçues :', data);
    return data;
  } catch (err) {
    console.error('Erreur API :', err);
    return null;
  }
}

// Fonction d'ajout via API (POST)
async function addDataToAPI(categorie, sousCategorie, infoText, raison, choixPrincipal) {
  try {
    const url = `http://localhost:3000/ajouter`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        choixPrincipal,
        categorie,
        sousCategorie,
        info: infoText,
        raison
      })
    });
    if (!response.ok) {
      throw new Error('Erreur API : ' + response.status);
    }
    const data = await response.json();
    console.log('Données ajoutées :', data);
    return data;
  } catch (err) {
    console.error('Erreur lors de l\'ajout :', err);
    return null;
  }
}

// Gestion des messages depuis popup.js
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'getMyData') {
    getDataFromAPI(msg.categorie, msg.sousCategorie, msg.infoText)
      .then(data => sendResponse({ success: data !== null, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
  if (msg.action === 'addMyData') {
    addDataToAPI(msg.categorie, msg.sousCategorie, msg.infoText, msg.raison, msg.choixPrincipal)
      .then(data => sendResponse({ success: data !== null, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});
