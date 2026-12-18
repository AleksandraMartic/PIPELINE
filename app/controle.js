// Contrôle fait par le programme, sans IA : "ok" ou "à vérifier".
const TOLERANCE = 0.05; // les factures suisses sont arrondies aux 5 centimes

const proche = (a, b) => Math.abs(a - b) <= TOLERANCE + 1e-9;
const absent = (v) => v === null || v === undefined || v === "";

function dateDepuisTexte(texte) {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(texte || "");
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

function problemesFacture(d) {
  const p = [];
  if (d.erreur) p.push("erreur de lecture : " + d.erreur);
  for (const champ of ["fournisseur", "date", "numero", "montant_ht", "tva", "montant_ttc"]) {
    if (absent(d[champ])) p.push("champ manquant : " + champ);
  }
  if (!d.qr) p.push("QR-facture introuvable");
  else if (absent(d.qr.montant)) p.push("le QR n'indique pas de montant");
  else if (!absent(d.montant_ttc) && !proche(d.qr.montant, d.montant_ttc)) {
    p.push(`montant du QR (${d.qr.montant}) différent du total TTC (${d.montant_ttc})`);
  }
  if (![d.montant_ht, d.tva, d.montant_ttc].some(absent) && !proche(d.montant_ht + d.tva, d.montant_ttc)) {
    p.push("HT + TVA ne donne pas le TTC");
  }
  return p;
}

function problemesOffre(d) {
  const p = [];
  if (d.erreur) p.push("erreur de lecture : " + d.erreur);
  for (const champ of ["fournisseur", "date", "validite"]) {
    if (absent(d[champ])) p.push("champ manquant : " + champ);
  }
  if (!Array.isArray(d.lignes) || d.lignes.length === 0) p.push("aucune ligne lue");
  else if (d.lignes.some((l) => absent(l.designation) || absent(l.quantite) || absent(l.prix))) {
    p.push("une ligne est incomplète");
  }
  const fin = dateDepuisTexte(d.validite);
  if (fin && fin < new Date()) p.push("offre échue");
  return p;
}

export function controler(type, donnees) {
  let problemes;
  if (type === "facture") problemes = problemesFacture(donnees || {});
  else if (type === "offre") problemes = problemesOffre(donnees || {});
  else return "à vérifier"; // à trier à la main
  if (problemes.length) console.log("à vérifier :", type, problemes);
  return problemes.length ? "à vérifier" : "ok";
}
