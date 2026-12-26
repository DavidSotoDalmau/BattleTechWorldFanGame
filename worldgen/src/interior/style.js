/* Estilo de interior por facción (Pulido 64). Módulo PURO (sin three).
   Cada rol de color ('wall', 'wood', 'fabric'...) se resuelve aquí: el mobiliario y las mallas piden roles, no colores sueltos. */
export const ROLES = ['wall', 'wall2', 'trim', 'floor', 'floor2', 'ceil', 'wood', 'wood2', 'fabric', 'fabric2', 'metal', 'dark', 'white', 'accent', 'gold', 'paper', 'stone', 'red', 'green', 'glass', 'lamp'];

const BASE = { white: '#e8e6df', dark: '#2a2b2f', metal: '#8d9298', glass: '#7fa6b8', green: '#3d6b4a', lamp: '#fff0c8', paper: '#efe6cf', red: '#a3261f', gold: '#c9a64a', stone: '#9a968b' };

export const STYLES = {
  davion: {
    id: 'davion', name: 'normando / medieval', floorKind: 'plank', doorKind: 'swing', winKind: 'plain',
    c: { wall: '#d8cfb8', wall2: '#a89b7e', trim: '#5a3d26', floor: '#7a5a3a', floor2: '#6e6a62', ceil: '#cdbfa0', wood: '#6b4528', wood2: '#4a2f1b', fabric: '#8a2f24', fabric2: '#1c3d8c', accent: '#d4a017', gold: '#c8a548', stone: '#8d8a82' },
    motifs: ['tapestry', 'fireplace', 'banner', 'shield', 'candelabra'], bed: 'fourposter', seat: 'bench', light: 'candle', big: 'stone',
  },
  kurita: {
    id: 'kurita', name: 'japonés ceremonial', floorKind: 'tatami', doorKind: 'slide', winKind: 'shoji',
    c: { wall: '#e8dcc0', wall2: '#2d221b', trim: '#3a2a1c', floor: '#c9b97a', floor2: '#5a4630', ceil: '#d9cfba', wood: '#5a3a22', wood2: '#3a2616', fabric: '#a3141c', fabric2: '#111114', accent: '#b3262a', gold: '#c9a64a', paper: '#f0e8d0', red: '#a3141c' },
    motifs: ['scroll', 'lantern', 'ikebana', 'katana', 'banner'], bed: 'futon', seat: 'cushion', light: 'paper', big: 'wood',
  },
  steiner: {
    id: 'steiner', name: 'barroco / industrial', floorKind: 'parquet', doorKind: 'swing', winKind: 'plain',
    c: { wall: '#c9c6bd', wall2: '#5d6168', trim: '#e8ecf2', floor: '#8c6b45', floor2: '#4d5057', ceil: '#dcd9d0', wood: '#5a3a28', wood2: '#3a2618', fabric: '#2f5fa8', fabric2: '#e8ecf2', accent: '#2f5fa8', gold: '#c9a64a', stone: '#7c7f86' },
    motifs: ['gilded', 'pipes', 'banner', 'portrait', 'chandelier'], bed: 'baroque', seat: 'chair', light: 'chandelier', big: 'stone',
  },
  marik: {
    id: 'marik', name: 'renacentista mediterráneo', floorKind: 'terracotta', doorKind: 'swing', winKind: 'arch',
    c: { wall: '#e8dcc0', wall2: '#c98c5c', trim: '#7d3c98', floor: '#b5623e', floor2: '#d9c39a', ceil: '#efe6d0', wood: '#7a4a2a', wood2: '#4e2f1a', fabric: '#7d3c98', fabric2: '#f4f0f7', accent: '#7d3c98', gold: '#c9a64a', stone: '#c9bea4' },
    motifs: ['arch', 'fresco', 'banner', 'plants', 'fountain'], bed: 'iron', seat: 'chair', light: 'lamp', big: 'stone',
  },
  liao: {
    id: 'liao', name: 'chino imperial', floorKind: 'stonetile', doorKind: 'moon', winKind: 'lattice',
    c: { wall: '#cfc6a8', wall2: '#7a2d24', trim: '#7a2d24', floor: '#57655c', floor2: '#3b2a22', ceil: '#3b2a22', wood: '#4a2a1c', wood2: '#2c1810', fabric: '#2f9a6b', fabric2: '#d9b24a', accent: '#c9a64a', gold: '#d9b24a', red: '#a3261f', green: '#2f6b52', stone: '#8d9a90' },
    motifs: ['lantern', 'screen', 'dragon', 'scroll', 'banner'], bed: 'canopy', seat: 'stool', light: 'lantern', big: 'wood',
  },
};

/* resuelve un rol; `shade` (0.5..1.4) oscurece/aclara */
export function roleColor(style, role, shade = 1) {
  const hex = (style && style.c && style.c[role]) || BASE[role] || '#888888';
  if (shade === 1) return hex;
  const n = parseInt(hex.slice(1), 16), k = (v) => Math.max(0, Math.min(255, Math.round(v * shade)));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => k(v).toString(16).padStart(2, '0')).join('');
}
export const styleOf = (factionId) => STYLES[factionId] || STYLES.davion;
