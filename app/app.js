import { trier } from "./tri.js";
import { extraire } from "./extraction.js";
import { controler } from "./controle.js";
import { lireCle } from "./fournisseur.js";

document.querySelector("#pdfs").addEventListener("change", async (e) => {
  const cle = lireCle();
  for (const fichier of e.target.files) {
    const type = await trier(fichier, cle);
    const donnees = await extraire(fichier, type, cle);
    const statut = controler(type, donnees);
    const ligne = document.querySelector("#lignes").insertRow();
    for (const v of [fichier.name, type, JSON.stringify(donnees), statut])
      ligne.insertCell().textContent = v;
  }
});
