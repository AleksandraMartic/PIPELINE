// Réglages du fournisseur d'IA : OpenAI (clé en haut de la page) ou Infomaniak
const API = "/infomaniak";

async function listerModeles(jeton, produit, sortie) {
  const r = await fetch(`${API}/2/ai/${produit}/openai/v1/models`, {
    headers: { Authorization: `Bearer ${jeton}` },
  });
  const texte = await r.text();
  if (!r.ok) return sortie(`Erreur ${r.status} : ${texte.slice(0, 300)}`);
  const liste = JSON.parse(texte).data || [];
  sortie(`${liste.length} modèles :`);
  for (const m of liste) sortie(" - " + m.id);
}

function installer() {
  const section = document.createElement("section");
  section.innerHTML =
    "<h2>Fournisseur d'IA</h2>" +
    '<p><label>Fournisseur <select id="fournisseur">' +
    '<option value="openai">OpenAI (clé en haut de la page)</option>' +
    '<option value="infomaniak">Infomaniak</option></select></label></p>' +
    '<p><label>Jeton Infomaniak <input id="jeton-ik" type="password" autocomplete="off"></label></p>' +
    '<p><label>Product ID <input id="produit-ik" type="text" value="115270"></label></p>' +
    '<p><label>Modèle <input id="modele-ik" type="text" size="45" value="mistralai/Mistral-Small-4-119B-2603"></label></p>' +
    '<button id="lister-modeles">Lister les modèles</button><pre id="resultat-ik"></pre>';
  document.body.append(section);
  const pre = section.querySelector("#resultat-ik");
  const sortie = (ligne) => { pre.textContent += ligne + "\n"; };
  section.querySelector("#lister-modeles").addEventListener("click", async () => {
    pre.textContent = "";
    const jeton = section.querySelector("#jeton-ik").value.trim();
    const produit = section.querySelector("#produit-ik").value.trim();
    if (!jeton || !produit) return sortie("Remplissez le jeton et le product ID.");
    try {
      await listerModeles(jeton, produit, sortie);
    } catch (e) {
      sortie("Erreur : " + (e.message || e));
    }
  });
}

installer();
