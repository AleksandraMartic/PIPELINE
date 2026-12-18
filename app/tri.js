import { classer, lireTexte } from "./fournisseur.js";

const SEUIL = 0.8; // en dessous, le document est trié à la main

export async function trier(fichier, cle) {
  try {
    const texte = await lireTexte(fichier);
    if (!texte || !cle) return "a_trier";

    const { choix, confiance, sur } = await classer(texte, cle);
    console.log(fichier.name, choix, confiance);
    const certain = sur && confiance >= SEUIL;
    return certain && (choix === "facture" || choix === "offre") ? choix : "a_trier";
  } catch (erreur) {
    console.warn(fichier.name, erreur);
    return "a_trier";
  }
}
