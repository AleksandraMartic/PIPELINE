import * as pdfjs from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
import jsQR from "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm";
import { lire } from "./fournisseur.js";
pdfjs.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

const nombre = { type: ["number", "null"] };
const texte = { type: ["string", "null"] };

const SCHEMAS = {
  facture: {
    type: "object",
    additionalProperties: false,
    required: ["fournisseur", "date", "numero", "montant_ht", "tva", "montant_ttc"],
    properties: {
      fournisseur: texte,
      date: texte,
      numero: texte,
      montant_ht: nombre,
      tva: nombre,
      montant_ttc: nombre,
    },
  },
  offre: {
    type: "object",
    additionalProperties: false,
    required: ["fournisseur", "date", "validite", "lignes"],
    properties: {
      fournisseur: texte,
      date: texte,
      validite: texte,
      lignes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["designation", "quantite", "prix"],
          properties: { designation: texte, quantite: nombre, prix: nombre },
        },
      },
    },
  },
};

const CONSIGNES = {
  facture:
    "Lis cette facture. Donne le fournisseur, la date (format JJ.MM.AAAA), le numéro de facture, " +
    "le montant HT, la TVA (en montant) et le montant TTC. " +
    "Les montants sont des nombres, sans devise. Si une information est absente ou incertaine, mets null : n'invente rien.",
  offre:
    "Lis cette offre. Donne le fournisseur, la date (format JJ.MM.AAAA), la validité (format JJ.MM.AAAA si c'est une date), " +
    "et chaque ligne avec sa désignation, sa quantité et son prix. " +
    "Les prix sont des nombres, sans devise. Si une information est absente ou incertaine, mets null : n'invente rien.",
};

// --- QR-facture : lu par une librairie, sans IA ---

function decoderQR(contenu) {
  const l = contenu.split(/\r?\n/);
  if (l[0] !== "SPC") return null; // ce n'est pas un QR-facture suisse
  return {
    iban: (l[3] || "").replace(/\s/g, ""),
    montant: l[18] ? Number(l[18]) : null,
    monnaie: l[19] || null,
    reference: l[28] || null,
  };
}

async function lireQR(fichier) {
  const pdf = await pdfjs.getDocument({ data: await fichier.arrayBuffer() }).promise;
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const vue = page.getViewport({ scale: 3 });
    const canvas = document.createElement("canvas");
    canvas.width = vue.width;
    canvas.height = vue.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    await page.render({ canvasContext: ctx, viewport: vue }).promise;
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(image.data, image.width, image.height);
    const qr = code && decoderQR(code.data);
    if (qr) return qr;
  }
  return null;
}

// --- Le reste : lu par le modèle (OpenAI ou Infomaniak, voir fournisseur.js) ---

export async function extraire(fichier, type, cle) {
  const resultat = {};
  if (type !== "facture" && type !== "offre") return resultat;
  if (type === "facture") {
    try {
      resultat.qr = await lireQR(fichier);
    } catch (erreur) {
      console.warn(fichier.name, "QR", erreur);
      resultat.qr = null;
    }
  }
  try {
    if (!cle) throw new Error("Pas de clé");
    Object.assign(resultat, await lire(fichier, type, CONSIGNES[type], SCHEMAS[type], cle));
  } catch (erreur) {
    console.warn(fichier.name, erreur);
    resultat.erreur = String(erreur.message || erreur);
  }
  return resultat;
}
