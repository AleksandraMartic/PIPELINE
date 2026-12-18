// Bonus 2 : connexion Infomaniak (liste des modèles du produit)
const API = "/infomaniak";

async function listerModeles(jeton, produit, sortie) {
  const r = await fetch(`${API}/2/ai/${produit}/openai/v1/models`, {
    headers: { Authorization: `Bearer ${jeton}` },
  });
  const texte = await r.text();
  if (!r.ok) return sortie(`Erreur ${r.status} : ${texte.slice(0, 300)}`);
  let donnees;
  try { donnees = JSON.parse(texte); } catch { return sortie(texte.slice(0, 500)); }
  const liste = Array.isArray(donnees.data) ? donnees.data : [];
  if (!liste.length) return sortie(JSON.stringify(donnees).slice(0, 800));
  sortie(`${liste.length} modèles :`);
  for (const m of liste) sortie(" - " + (m.id || JSON.stringify(m)));
}

function installer() {
  const section = document.createElement("section");
  section.innerHTML =
    "<h2>Infomaniak</h2>" +
    '<p><label>Jeton Infomaniak <input id="jeton-ik" type="password" autocomplete="off"></label></p>' +
    '<p><label>Product ID <input id="produit-ik" type="text" value="115270"></label></p>' +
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
