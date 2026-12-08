// Rangos fijados a mano. Tienen prioridad sobre los de la API y icons.js no los toca.
// Formato: 'Nombre#TAG': ['TIER'] o ['TIER', 'División']
// TIER: IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND, MASTER, GRANDMASTER, CHALLENGER
const RANK_OVERRIDES = {
  // YGG 1 (Top, Jg, Mid, ADC, Supp)
  'GeorgeMyte#YGG': ['EMERALD'],
  'GetRektSai#YGG': ['CHALLENGER'],
  'Shirox#YGG': ['DIAMOND'],
  'Mato#YGG': ['GRANDMASTER'],
  'Pandora#YGG': ['GOLD'],
  // YGG 2 (Top, Jg, Mid, ADC, Supp)
  'ElJoan#LAS': ['MASTER'],
  'papadepchero#YGG': ['EMERALD'],
  'RefuerzoDeJamon#YGG': ['EMERALD'],
  'Kaiv#YGG': ['GOLD'],
  'AleSze#YGG': ['MASTER'],
  // Otros
  'MilanesaEnj0yer#LAS': ['GRANDMASTER'],
  'CLG Kevincitoo12#2002': ['SILVER'],
  'TR skaip#NASHE': ['MASTER'],
};
