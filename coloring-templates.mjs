// Keep each source stable: a child's saved strokes are keyed by this identifier.
// Only the files in this catalogue can be opened as built-in drawings.
export const bow = {
  source:"builtin-coloring:mimi-noeud", title:"Le nœud de Mimi",
  image:"/mon-mimi/atelier-noeud.svg", theme:"Fêtes"
};

// Scenes also appear alongside the simpler subjects in their own theme.
const landscapes = [
  ["printemps-poussin","Le poussin et les tulipes","Animaux","Printemps"],
  ["printemps-maison","Le cerisier en fleurs","Nature","Printemps"],
  ["ete-panda","Panda à la plage","Animaux","Été"],
  ["ete-maison","Les cerises du jardin","Nature","Été"],
  ["automne-herisson","Le hérisson et les feuilles","Animaux","Automne"],
  ["automne-maison","La citrouille du jardin","Nature","Automne"],
  ["hiver-lapin","Le lapin des neiges","Animaux","Hiver"],
  ["hiver-maison","Le jardin sous la neige","Nature","Hiver"],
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

function drawing([slug,title,theme,season], landscape) {
  return {source:"builtin-coloring:"+slug, title, theme, landscape, season, image:"/brand/colorings/"+slug+".svg"};
}

export function inTheme(item, theme) {
  return theme === "Tous" || item.theme === theme ||
    (theme === "Paysages" && item.landscape === true) ||
    (theme === "Saisons" && Boolean(item.season));
}

export const drawingThemes = ["Tous","Saisons","Animaux","Paysages","Jeux","Nature","Goûter","Fêtes"];

// Keep a mix of simple shapes, animals and scenes on the first screen.
// In discovery mode the two unlocked pages still come first.
const highlights = ["ete-panda","mimi-noeud","printemps-maison","automne-herisson",
  "aya-cerf-volant","hiver-lapin","cupcake","tulipes"].map(slug=>"builtin-coloring:"+slug);
function rank(item) {
  if (item.source.startsWith("discovery-coloring:")) return -1;
  const index = highlights.indexOf(item.source);
  return index < 0 ? highlights.length : index;
}

export function drawingPage(choices, theme, requestedPage=1) {
  const items = choices.filter(item => inTheme(item,theme));
  if (theme === "Tous") items.sort((a,b)=>rank(a)-rank(b));
  const size = 8;
  const pages = Math.ceil(items.length / size) || 1;
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= pages ? requestedPage : 1;
  return {page, pages, items:items.slice((page-1)*size,page*size)};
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
