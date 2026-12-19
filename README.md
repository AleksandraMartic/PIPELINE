# Pipeline de documents

Application de l'exercice « Le pipeline de documents » (Hôtel Les Mélèzes SA, Champéry), Module 2, Atelier 2 du Brevet fédéral AI Business Specialist (CREA).

Elle prend des PDF, les trie, lit leurs champs et produit un tableau où chaque ligne porte un statut **ok** ou **à vérifier**, calculé par le programme.

## Ce que fait l'application

1. **Tri** : facture, offre, ou « à trier à la main » en cas de doute (confiance sous 80 %).
2. **Facture** : le QR-bill suisse est lu par code (pdf.js et jsQR, sans IA), les autres champs par un modèle d'IA.
3. **Offre** : fournisseur, date, validité, lignes (désignation, quantité, prix).
4. **Contrôle** : le programme compare les montants (QR, HT, TVA, TTC) et décide du statut.

## Lancer l'application

Il faut Docker Desktop.

```
git clone https://github.com/AleksandraMartic/PIPELINE.git
cd PIPELINE
docker compose up -d
```

Ouvrir ensuite http://localhost:8080.

## Clés

Chacun utilise sa propre clé, collée dans le champ de la page. Elle n'est jamais dans le code ni dans le dépôt, et elle disparaît au rechargement.

- **OpenAI** (par défaut) : clé créée sur platform.openai.com, collée dans « Clé OpenAI ».
- **Infomaniak** (option) : jeton collé dans « Jeton Infomaniak ». Les appels passent par un proxy nginx local (`nginx.conf`).

## Tests

La section « Tests » de la page lance deux tests avec un seul bouton : justesse (réponses de référence, champ par champ) et stabilité (10 relectures du même document). À relancer à chaque changement de modèle.

## Contenu du dépôt

- `app/` : l'application (pages et modules JavaScript)
- `compose.yaml`, `nginx.conf` : lancement avec Docker
- `docs/` : synthèse du projet (PDF)

Synthèse complète : [docs/Synthese-pipeline-de-documents.pdf](docs/Synthese-pipeline-de-documents.pdf)
