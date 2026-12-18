import * as pdfjs from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
pdfjs.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

// Un seul endroit où l'on parle à l'IA : OpenAI ou Infomaniak, selon le choix dans la page.
const MODELE_OPENAI = "gpt-6-luna";

const valeur = (selecteur, defaut = "") =>
  document.querySelector(selecteur)?.value?.trim() || defaut;

export const fournisseur = () => valeur("#fournisseur", "openai");

// La "clé" transmise aux autres modules : celle du fournisseur choisi.
export function lireCle() {
  return fournisseur() === "infomaniak" ? valeur("#jeton-ik") : valeur("#cle");
}

export async function lireTexte(fichier) {
  const pdf = await pdfjs.getDocument({ data: await fichier.arrayBuffer() }).promise;
  let texte = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const contenu = await (await pdf.getPage(n)).getTextContent();
    texte += contenu.items.map((i) => (i.str ?? "") + (i.hasEOL ? "\n" : " ")).join("") + "\n";
  }
  return texte.trim();
}

// --- Infomaniak : API compatible OpenAI (chat/completions), texte en entrée ---

function extraireJSON(contenu) {
  const debut = contenu.indexOf("{");
  const fin = contenu.lastIndexOf("}");
  if (debut < 0 || fin < debut) throw new Error("Réponse sans JSON : " + contenu.slice(0, 120));
  return JSON.parse(contenu.slice(debut, fin + 1));
}

async function demanderInfomaniak(consigne, texte, cle) {
  const produit = valeur("#produit-ik", "115270");
  const reponse = await fetch(`/infomaniak/2/ai/${produit}/openai/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cle}` },
    body: JSON.stringify({
      model: valeur("#modele-ik"),
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Tu lis des documents d'un hôtel suisse. Tu réponds uniquement par un objet JSON valide, sans aucun texte autour.",
        },
        { role: "user", content: `${consigne}\n\nDOCUMENT :\n${texte}` },
      ],
    }),
  });
  if (!reponse.ok) throw new Error(`API ${reponse.status} : ${await reponse.text()}`);
  const contenu = (await reponse.json()).choices?.[0]?.message?.content;
  if (!contenu) throw new Error("Pas de réponse du modèle");
  return extraireJSON(contenu);
}

// Remet la réponse dans la forme du schéma : champs manquants = null, nombres en nombres.
function enNombre(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const n = Number(v.replace(/['’\s]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function normaliser(v, schema) {
  const types = [].concat(schema.type);
  if (types.includes("object")) {
    const source = v && typeof v === "object" ? v : {};
    const sortie = {};
    for (const [nom, sousSchema] of Object.entries(schema.properties)) {
      sortie[nom] = normaliser(source[nom], sousSchema);
    }
    return sortie;
  }
  if (types.includes("array")) return Array.isArray(v) ? v.map((x) => normaliser(x, schema.items)) : [];
  if (types.includes("number")) return enNombre(v);
  return v === undefined || v === null ? null : String(v);
}

const CONSIGNE_TRI =
  "De quel type de document s'agit-il ? " +
  "facture = demande de paiement pour des biens ou services fournis ; " +
  "offre = devis ou proposition de prix, pas encore acceptée ; " +
  "autre = tout le reste (courrier, rappel de paiement, bulletin de livraison, publicité, invitation). " +
  "En cas de doute, choisis autre. " +
  'Réponds uniquement par {"choix":"facture" ou "offre" ou "autre","confiance":nombre entre 0 et 1}.';

// --- Tri : un choix et une confiance ---

export async function classer(texte, cle) {
  if (fournisseur() === "infomaniak") {
    const o = await demanderInfomaniak(CONSIGNE_TRI, texte.slice(0, 8000), cle);
    return {
      choix: String(o.choix ?? "").toLowerCase().trim(),
      confiance: Number(o.confiance) || 0,
      sur: true,
    };
  }
  const reponse = await fetch("https://api.openai.com/v1/decisions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cle}` },
    body: JSON.stringify({
      model: MODELE_OPENAI,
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
  return { choix: r.choice, confiance: r.confidence, sur: r.type === "choice" };
}

// --- Extraction : un objet conforme au schéma ---

function enBase64(fichier) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resolve(lecteur.result); // "data:application/pdf;base64,..."
    lecteur.onerror = () => reject(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

export async function lire(fichier, type, consigne, schema, cle) {
  if (fournisseur() === "infomaniak") {
    const complete =
      `${consigne}\nRéponds uniquement par un objet JSON de cette forme (JSON Schema) :\n${JSON.stringify(schema)}`;
    return normaliser(await demanderInfomaniak(complete, await lireTexte(fichier), cle), schema);
  }
  const reponse = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cle}` },
    body: JSON.stringify({
      model: MODELE_OPENAI,
      input: [
        {
          role: "user",
          content: [
            { type: "input_file", filename: fichier.name, file_data: await enBase64(fichier) },
            { type: "input_text", text: consigne },
          ],
        },
      ],
      text: { format: { type: "json_schema", name: type, strict: true, schema } },
    }),
  });
  if (!reponse.ok) throw new Error(`API ${reponse.status} : ${await reponse.text()}`);
  const json = await reponse.json();
  const contenus = (json.output || []).flatMap((o) => o.content || []);
  if (contenus.some((c) => c.type === "refusal")) throw new Error("Le modèle a refusé de répondre");
  const sortie = contenus.find((c) => c.type === "output_text");
  if (!sortie) throw new Error("Pas de réponse du modèle");
  return JSON.parse(sortie.text);
}
