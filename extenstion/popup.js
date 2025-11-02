
const menu1 = document.getElementById("menu1");
const menu2 = document.getElementById("menu2");
const menu3 = document.getElementById("menu3");
const info = document.getElementById("info");
const raisonInput = document.getElementById("raison");
const valider = document.getElementById("valider");

// Quand on change la catégorie
menu2.addEventListener("change", () => {
  const choix = menu2.value;

  // Vide menu3 à chaque changement
  menu3.innerHTML = "";

  if (choix === "c") {
    ajouterOptionsMenu3(["Facebook", "Instagram", "Snapchat", "Autre"]);
  } else {
    // si autre catégorie, remettre une option vide
    const opt = document.createElement("option");
    opt.textContent = "-- Sélectionne la catégorie d'abord --";
    opt.value = "";
    menu3.appendChild(opt);
  }
});

// Fonction pour remplir menu3
function ajouterOptionsMenu3(liste) {
  // ajoute une option vide en premier
  const empty = document.createElement("option");
  empty.textContent = "-- Choisir --";
  empty.value = "";
  menu3.appendChild(empty);

  liste.forEach(item => {
    const opt = document.createElement("option");
    opt.textContent = item;
    opt.value = item.toLowerCase();
    menu3.appendChild(opt);
  });
}

valider.addEventListener("click", () => {
  const actionChoisie = menu1.value; // "option1" ou "option2"
  const categorie = menu2.value;
  const sousCategorie = menu3.value;
  const infoText = info.value.trim();
  const raisonText = raisonInput.value.trim();
  const outputElem = document.getElementById("resultats");

  if (!categorie || !infoText) {
    alert("Veuillez remplir au moins la catégorie et l'information.");
    return;
  }

  if (actionChoisie === "option1") {
    // Vérification uniquement
    chrome.runtime.sendMessage(
      {
        action: "getMyData",
        categorie,
        sousCategorie,
        infoText
      },
      response => {
        if (response && response.success) {
          outputElem.textContent = JSON.stringify(response.data, null, 2);
        } else {
          outputElem.textContent = "Erreur lors de la récupération : " + (response && response.error ? response.error : "Aucune donnée");
        }
      }
    );
  } else if (actionChoisie === "option2") {
    // Ajout d'une fraude
    chrome.runtime.sendMessage(
      {
        action: "addMyData",
        categorie,
        sousCategorie,
        infoText,
        raison: raisonText,
        choixPrincipal: actionChoisie
      },
      response => {
        if (response && response.success) {
          outputElem.textContent = "✅ Ajout réussi : " + JSON.stringify(response.data, null, 2);
        } else {
          outputElem.textContent = "❌ Erreur lors de l’ajout : " + (response && response.error ? response.error : "");
        }
      }
    );
  } else {
    alert("Veuillez choisir une action dans le premier menu.");
  }
});
