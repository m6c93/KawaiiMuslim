// Keep each source stable: a child's saved strokes are keyed by this identifier.
// Only the files in this catalogue can be opened as built-in drawings.
export const bow = {
  source:"builtin-coloring:mimi-noeud", title:"Le nœud de Mimi",
  image:"/mon-mimi/atelier-noeud.svg", theme:"Fêtes"
};

// Scenes also appear alongside the simpler subjects in their own theme.
const landscapes = [
  ["panda-lac","Panda sur le lac","Animaux"],
  ["maison-pommier","La maison du verger","Nature"],
  ["lapin-maison","La maison du lapin","Animaux"],
  ["baleine-mer","La baleine et son île","Animaux"],
  ["renard-bois","Le renard endormi","Animaux"],
  ["chaton-fenetre","Chaton au balcon","Animaux"],
  ["chalet-neige","Le chalet sous la neige","Nature"],
  ["canard-etang","Le caneton sur l’étang","Animaux"],
  ["village-lune","Le village au clair de lune","Fêtes"],
  ["manchot-banquise","Sur la banquise","Animaux"],
  ["mouton-pre","Le mouton dans le pré","Animaux"],
  ["phare-plage","Le phare et le voilier","Nature"]
];

const simple = [
  ["panda","Le câlin du panda","Animaux"],
  ["aya-cerf-volant","Le cerf-volant d’Aya","Jeux"],
  ["panda-jardin","Panda au jardin","Animaux"],
  ["ali-ballon","Ali joue au ballon","Jeux"],
  ["pandas-foret","Pandas en forêt","Animaux"],
  ["glace","La glace","Goûter"],
  ["lapin","Le petit lapin","Animaux"],
  ["arc-en-ciel","L’arc-en-ciel","Nature"],
  ["mosquee","La mosquée","Fêtes"],
  ["chaton","Le chaton","Animaux"],
  ["fusee","La fusée","Jeux"],
  ["tortue","La tortue","Animaux"],
  ["fleur","La marguerite","Nature"],
  ["cupcake","Le petit gâteau","Goûter"],
  ["bateau","Le voilier","Jeux"],
  ["papillon","Le papillon","Animaux"],
  ["lanterne","La lanterne","Fêtes"],
  ["pasteque","La pastèque","Goûter"],
  ["voiture","La petite voiture","Jeux"],
  ["tulipes","Les tulipes","Nature"],
  ["kaaba","La Kaaba","Fêtes"],
  ["montgolfiere","La montgolfière","Jeux"],
  ["bonbon","Le bonbon","Goûter"],
  ["cadeau","Le cadeau de l’Aïd","Fêtes"],
  ["train","Le petit train","Jeux"],
  ["poire","La poire","Goûter"],
  ["ballons","Les ballons","Fêtes"],
  ["tasse","Le chocolat chaud","Goûter"]
];

function drawing([slug,title,theme], landscape) {
  return {source:"builtin-coloring:"+slug, title, theme, landscape, image:"/brand/colorings/"+slug+".svg"};
}

export function inTheme(item, theme) {
  return theme === "Tous" || item.theme === theme || (theme === "Paysages" && item.landscape === true);
}

// Use light covers in the grid, but keep the original canvas sizes for drafts.
const classics = [
  ["lune-ramadan","La lune de Ramadan","Fêtes"],
  ["abeille-coran","L’abeille du Coran","Animaux"],
  ["tapis-priere","Le tapis de prière","Fêtes"]
].map(([slug,title,theme]) => ({
  source:"builtin-coloring:"+slug, title, theme,
  image:"/brand/assets/coloring-"+slug+".png", thumbnail:"/brand/mobile/coloring-"+slug+".webp"
}));

export const templates = [
  ...landscapes.map(item=>drawing(item,true)),
  bow, ...simple.map(item=>drawing(item,false)), ...classics
];
