import { trier } from "./tri.js";
import { extraire } from "./extraction.js";
import { REFERENCE } from "./reference.js";

// --- comparaison ---
const norm = (t) =>
  String(t ?? "").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

function dateDe(t) {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(String(t ?? ""));
  return m ? `${m[1].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[3]}` : null;
}

const memeTexte = (a, b) => norm(a) === norm(b);
const memeDate = (a, b) => dateDe(a) !== null && dateDe(a) === dateDe(b);
const memeNombre = (a, b) => typeof a === "number" && Math.abs(a - b) < 0.005;

function comparer(ref, lu) {
  const r = [];
  const ajouter = (champ, ok, attendu, trouve) => r.push({ champ, ok, attendu, trouve });
  if (ref.type === "facture") {
    ajouter("fournisseur", memeTexte(lu.fournisseur, ref.fournisseur), ref.fournisseur, lu.fournisseur);
    ajouter("date", memeDate(lu.date, ref.date), ref.date, lu.date);
    ajouter("numero", memeTexte(lu.numero, ref.numero), ref.numero, lu.numero);
    ajouter("montant_ht", memeNombre(lu.montant_ht, ref.montant_ht), ref.montant_ht, lu.montant_ht);
    ajouter("tva", memeNombre(lu.tva, ref.tva), ref.tva, lu.tva);
    ajouter("montant_ttc", memeNombre(lu.montant_ttc, ref.montant_ttc), ref.montant_ttc, lu.montant_ttc);
    ajouter("montant du QR", memeNombre(lu.qr?.montant, ref.qr_montant), ref.qr_montant, lu.qr?.montant);
  } else {
    ajouter("fournisseur", memeTexte(lu.fournisseur, ref.fournisseur), ref.fournisseur, lu.fournisseur);
    ajouter("date", memeDate(lu.date, ref.date), ref.date, lu.date);
    ajouter("validité", memeDate(lu.validite, ref.validite), ref.validite, lu.validite);
    const lignes = Array.isArray(lu.lignes) ? lu.lignes : [];
    ajouter("nombre de lignes", lignes.length === ref.lignes.length, ref.lignes.length, lignes.length);
    ref.lignes.forEach((l, i) => {
      const x = lignes[i] || {};
      const ok = memeTexte(x.designation, l.designation) && memeNombre(x.quantite, l.quantite) && memeNombre(x.prix, l.prix);
      ajouter(`ligne ${i + 1}`, ok, l.designation, x.designation);
    });
  }
  return r;
}
// --- fin comparaison ---

async function testJustesse(fichiers, cle, sortie) {
  let bons = 0;
  let total = 0;
  for (const [nom, ref] of Object.entries(REFERENCE)) {
    const fichier = fichiers.find((f) => f.name === nom);
    if (!fichier) {
      sortie(`✗ ${nom} : fichier non choisi`);
      continue;
    }
    const type = await trier(fichier, cle);
    total += 1;
    if (type === ref.type) bons += 1;
    else sortie(`✗ ${nom} : type lu « ${type} », attendu « ${ref.type} »`);
    const resultats = comparer(ref, await extraire(fichier, type, cle));
    const justes = resultats.filter((x) => x.ok).length;
    bons += justes;
    total += resultats.length;
    sortie(`${nom} : ${justes}/${resultats.length} champs justes`);
    for (const x of resultats.filter((y) => !y.ok)) {
      sortie(`   ✗ ${x.champ} : attendu « ${x.attendu} », lu « ${x.trouve} »`);
    }
  }
  sortie(`SCORE : ${bons}/${total}` + (total ? ` (${Math.round((100 * bons) / total)} %)` : ""));
}

async function testStabilite(fichiers, cle, sortie, nom = "05-facture-menuiserie.pdf", fois = 10) {
  const fichier = fichiers.find((f) => f.name === nom);
  if (!fichier) return sortie(`✗ stabilité : ${nom} non choisi`);
  const reponses = new Map();
  for (let i = 1; i <= fois; i++) {
    sortie(`   lecture ${i}/${fois}…`);
    const texte = JSON.stringify(await extraire(fichier, "facture", cle));
    reponses.set(texte, (reponses.get(texte) || 0) + 1);
  }
  const meilleur = Math.max(...reponses.values());
  sortie(`STABILITÉ (${nom}) : ${meilleur}/${fois} réponses identiques` +
    (reponses.size > 1 ? ` (${reponses.size} versions différentes)` : ""));
}

function installer() {
  const section = document.createElement("section");
  section.innerHTML =
    "<h2>Tests</h2>" +
    '<p>Choisissez 01-facture-laiterie, 05-facture-menuiserie et 06-offre-cuisine.</p>' +
    '<input id="fichiers-test" type="file" accept="application/pdf" multiple> ' +
    '<button id="lancer-tests">Lancer les deux tests</button><pre id="resultat-tests"></pre>';
  document.body.append(section);
  const pre = section.querySelector("#resultat-tests");
  const sortie = (ligne) => { pre.textContent += ligne + "\n"; };
  section.querySelector("#lancer-tests").addEventListener("click", async () => {
    const cle = document.querySelector("#cle")?.value || "";
    const fichiers = [...section.querySelector("#fichiers-test").files];
    pre.textContent = "";
    if (!cle) return sortie("Collez d'abord la clé dans le champ en haut de la page.");
    if (!fichiers.length) return sortie("Choisissez d'abord les fichiers de test.");
    try {
      sortie("— Test de justesse —");
      await testJustesse(fichiers, cle, sortie);
      sortie("\n— Test de stabilité —");
      await testStabilite(fichiers, cle, sortie);
    } catch (erreur) {
      sortie("Erreur : " + (erreur.message || erreur));
    }
  });
}

installer();
