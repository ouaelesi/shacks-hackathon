/*
  server.js - petit serveur Express pour tester l'extension localement
  - GET /verifier?cat=...&sub=...&info=...
  - POST /ajouter   (json body: { categorie, sousCategorie, info, raison })
*/
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/verifier', (req, res) => {
  const { cat, sub, info } = req.query;
  // simulation: on retourne un objet indiquant si l'info existe ou non
  const exists = info && info.length % 2 === 0; // juste une règle factice pour tester
  res.json({
    statut: 'OK',
    action: 'verifier',
    categorie: cat || null,
    sousCategorie: sub || null,
    info,
    exists,
    message: exists ? 'Info trouvée dans la base (simulation)' : 'Aucune trace trouvée (simulation)'
  });
});

app.post('/ajouter', (req, res) => {
  const { categorie, sousCategorie, info, raison } = req.body;
  // simulation: renvoyer l'objet enregistré
  res.json({
    statut: 'Enregistré',
    action: 'ajouter',
    categorie: categorie || null,
    sousCategorie: sousCategorie || null,
    info: info || null,
    raison: raison || null,
    id: Math.floor(Math.random() * 100000)
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ API de test sur http://localhost:${PORT}`);
});
