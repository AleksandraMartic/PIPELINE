// Bonnes réponses notées à la main, vérifiées sur les PDF.
export const REFERENCE = {
  "05-facture-menuiserie.pdf": {
    type: "facture",
    fournisseur: "Menuiserie Berthoud & Fils SA",
    date: "07.12.2026",
    numero: "MB-1207",
    montant_ht: 2733,
    tva: 221.37,
    montant_ttc: 2954.35,
    qr_montant: 2932.65,
  },
  "01-facture-laiterie.pdf": {
    type: "facture",
    fournisseur: "Laiterie du Val-d'Illiez SA",
    date: "01.12.2026",
    numero: "LV-2026-0871",
    montant_ht: 1451.4,
    tva: 117.56,
    montant_ttc: 1568.95,
    qr_montant: 1568.95,
  },
  "06-offre-cuisine.pdf": {
    type: "offre",
    fournisseur: "Équipements Pro-Cuisine SA",
    date: "02.12.2026",
    validite: "31.01.2027",
    lignes: [
      { designation: "Lave-vaisselle à capot Hobart AMX", quantite: 1, prix: 8900 },
      { designation: "Adoucisseur d'eau intégré", quantite: 1, prix: 1250 },
      { designation: "Installation et mise en service", quantite: 1, prix: 680 },
      { designation: "Reprise de l'ancienne machine", quantite: 1, prix: -400 },
    ],
  },
};
