// Markette satılan kozmetikler ve etkileri.
// Kalemler (altın): çizginin rengi + fiziği (jöle zıplatır). Kostümler (yıldız): sürücünün renkleri + aksesuar.
// İzler (altın): arka tekerden çıkan parçacıklar. İsimler/açıklamalar i18n.js'te (pen.* / fit.* / trail.*).

export const PENS = [
  { id: 'classic', price: 0, top: '#ffd23e', front: '#f7a52c', edge: '#e0801c', restitution: 0, friction: 1.0 },
  { id: 'rainbow', price: 800, rainbow: true, restitution: 0, friction: 1.0 },
  { id: 'jelly', price: 1500, top: '#ff9ad2', front: '#ff4fa8', edge: '#d9338a', restitution: 0.55, friction: 0.8 },
  { id: 'neon', price: 2500, top: '#c8fdff', front: '#27f3ff', edge: '#12b6d8', glow: true, restitution: 0, friction: 1.0 },
];

export const OUTFITS = [
  { id: 'noob', price: 0, skin: '#ffd21f', shirt: '#1683e8', collar: '#0a5590', pants: '#98d42e', shoe: '#23232b', hair: '#6b4428' },
  { id: 'ninja', price: 60, skin: '#f2c9a0', shirt: '#22263a', collar: '#ff3b3b', pants: '#22263a', shoe: '#111318', hair: '#22263a', acc: 'headband' },
  { id: 'cowboy', price: 90, skin: '#f0c090', shirt: '#f1e6cc', collar: '#8b5a2b', pants: '#3b62c9', shoe: '#6b3a1e', hair: '#6b4428', acc: 'cowboyHat', vest: '#8b5a2b' },
  { id: 'pirate', price: 120, skin: '#e9b889', shirt: '#ffffff', collar: '#20224a', pants: '#20224a', shoe: '#3a2a1a', hair: '#3a2a1a', acc: 'bandana', stripes: '#ff3b3b' },
  { id: 'royal', price: 160, skin: '#ffd21f', shirt: '#8a3cff', collar: '#ffd21a', pants: '#5a2bb0', shoe: '#ffd21a', hair: '#6b4428', acc: 'crown', cape: '#b04cff' },
  { id: 'astro', price: 220, skin: '#ffd21f', shirt: '#f2f5f8', collar: '#ff7a1a', pants: '#dfe5ec', shoe: '#8a93a0', hair: '#6b4428', acc: 'helmet' },
  { id: 'hero', price: 280, skin: '#ffd21f', shirt: '#e8303a', collar: '#ffd21a', pants: '#2f5bd8', shoe: '#e8303a', hair: '#20224a', acc: 'emblem', cape: '#2f5bd8' },
  { id: 'robot', price: 350, skin: '#b9c2cc', shirt: '#8a95a3', collar: '#27f3ff', pants: '#6f7a88', shoe: '#3d4452', hair: '#b9c2cc', acc: 'antenna' },
];

// kind: 0 yumuşak ışık, 1 kare konfeti, 2 yıldız, 3 kalp, 4 kar tanesi (backdrop.js FX gölgelendiricisi)
export const TRAILS = [
  { id: 'none', price: 0 },
  { id: 'rainbow', price: 300, colors: ['#ff3b5c', '#ff9a1f', '#ffd21a', '#3fd84a', '#27c8ff', '#9c5cff'], kind: 1, size: 0.22, rise: 1.2 },
  { id: 'fire', price: 600, colors: ['#ff3b1a', '#ff7a1a', '#ffd21a'], kind: 0, size: 0.42, rise: 2.4 },
  { id: 'stars', price: 900, colors: ['#ffd21a', '#fff3a0'], kind: 2, size: 0.4, rise: 1.6 },
  { id: 'hearts', price: 1200, colors: ['#ff4f7b', '#ff8fc8'], kind: 3, size: 0.42, rise: 1.8 },
  { id: 'snow', price: 1500, colors: ['#ffffff', '#d9f0ff'], kind: 4, size: 0.42, rise: 0.8 },
];

export const byId = (list, id) => list.find(x => x.id === id) || list[0];
