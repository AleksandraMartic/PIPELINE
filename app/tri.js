import * as pdfjs from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
pdfjs.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

const SEUIL = 0.8; // en dessous, le document est trié à la main

async function lireTexte(fichier) {
  const pdf = await pdfjs.getDocument({ data: await fichier.arrayBuffer() }).promise;
  let texte = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const contenu = await (await pdf.getPage(n)).getTextContent();
    texte += contenu.items.map((i) => i.str ?? "").join(" ") + "\n";
  }
  return texte.trim();
}

export async function trier(fichier, cle) {
  try {
    const texte = await lireTexte(fichier);
    if (!texte || !cle) return "a_trier";

    const reponse = await fetch("https://api.openai.com/v1/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${cle}` },
      body: JSON.stringify({
        model: "gpt-6-luna",
        input: texte,
        questions: [{
          type: "choice",
          name: "type",
          instructions: "De quel type de document s'agit-il ? En cas de doute, choisir autre.",
          choices: [
            { value: "facture", description: "Demande de paiement pour des biens ou services fournis" },
            { value: "offre", description: "Devis ou proposition de prix, pas encore acceptée" },
            { value: "autre", description: "Tout le reste : courrier, rappel, bulletin de livraison, publicité" },
          ],
        }],
      }),
    });
    if (!reponse.ok) throw new Error(`API ${reponse.status} : ${await reponse.text()}`);

    const r = (await reponse.json()).answers[0];
    console.log(fichier.name, r.choice, r.confidence);
    const sur = r.type === "choice" && r.confidence >= SEUIL;
    return sur && (r.choice === "facture" || r.choice === "offre") ? r.choice : "a_trier";
  } catch (erreur) {
    console.warn(fichier.name, erreur);
    return "a_trier";
  }
}
