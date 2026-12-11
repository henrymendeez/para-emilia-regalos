// Gift list captured from the original registry (regalos.bodafatimayhenry.online)
// on 2026-12-11. Duplicates removed. Product photos are not reused: each gift
// shows an illustrated category tile until real images are approved.
// Prices marked "est." in the case study were cut off in the capture and are
// estimates for the demo (basurero, therapearl and some pack totals).
export type Category = 'dormir' | 'bano' | 'comer' | 'ropa' | 'paseo' | 'cuidado' | 'juego';

export interface Gift {
  id: string;
  name: string;
  note?: string;
  size?: string;
  price?: number;
  category: Category;
  reserved: boolean;
  pack?: boolean;
  reasons?: string[];
}

export const categories: { id: Category; label: string }[] = [
  { id: 'ropa', label: 'Ropa' },
  { id: 'dormir', label: 'Dormir' },
  { id: 'comer', label: 'Comer' },
  { id: 'bano', label: 'Baño' },
  { id: 'paseo', label: 'Paseo' },
  { id: 'cuidado', label: 'Cuidado' },
  { id: 'juego', label: 'Juego' },
];

const g = (
  id: string,
  name: string,
  category: Category,
  reserved: boolean,
  extra: Partial<Gift> = {},
): Gift => ({ id, name, category, reserved, ...extra });

export const gifts: Gift[] = [
  g('coche', 'Coche color beige', 'paseo', true, { note: 'Travel system con portabebé' }),
  g('banera', 'Bañera para bebé rosada', 'bano', true),
  g('biberon-avent', 'Biberón Avent Natural', 'comer', true),
  g('biberon-pigeon', 'Biberón de vidrio Pigeon Softouch', 'comer', true),
  g('colecho', 'Cuna colecho', 'dormir', true, { note: 'Cuna colecho Marion · beige' }),
  g('toalla', 'Toalla bebé niña pack x2', 'bano', true),
  g('mecedora', 'Mecedora eléctrica para bebé', 'dormir', true),
  g('saco', 'Pijama saco de dormir de algodón bambú', 'dormir', true, { size: 'Talla S o M' }),
  g('manta-carters', 'Manta niña pack x4 algodón Carter’s', 'dormir', false, {
    price: 89.9,
    note: 'Pack de 4 mantas infantiles de algodón',
    reasons: ['100% algodón', 'Pack de 4 mantas', 'Tamaño infantil'],
  }),
  g('calentador', 'Calentador de biberones doble', 'comer', true),
  g('escurridor', 'Escurridor de biberones rosado', 'comer', false, {
    price: 99.9,
    note: 'Escurridor con tapa, organizador y bandeja',
    reasons: ['Con tapa', 'Organiza y seca biberones', 'Incluye bandeja'],
  }),
  g('panalera', 'Mochila pañalera con cambiador', 'paseo', true),
  g('muselina', 'Manta muselina para bebé pack x3', 'dormir', false, {
    price: 109.9,
    note: 'Pack de 3 mantas de muselina 100% algodón',
    reasons: ['Suave y respirable', '100% algodón', 'Pack de 3 unidades'],
  }),
  g('ruido-blanco', 'Máquina portátil de ruido blanco', 'dormir', false, {
    price: 109.9,
    note: 'Sonidos relajantes y luz nocturna',
    reasons: ['26 sonidos relajantes', 'Batería de hasta 20 horas', 'Luz nocturna integrada'],
  }),
  g('biberon-vidrio', 'Biberón Avent Natural 3.0 de vidrio', 'comer', true),
  g('sabanas-colecho', 'Sábanas bajeras para colecho pack x2', 'dormir', false, {
    price: 109,
    reasons: ['100% algodón', 'Pack de 2 unidades', 'Diseño para colecho'],
  }),
  g('manta-corazones', 'Manta de bebé de algodón corazones', 'dormir', true),
  g('body-x5', 'Body bebé niña pack x5', 'ropa', true, { size: 'Talla 3 meses' }),
  g('body-x5-yamp', 'Body bebé niña pack x5 Yamp', 'ropa', true, { size: 'Talla 3–6 meses' }),
  g('body-x4', 'Body bebé pack x4 Carter’s', 'ropa', false, {
    price: 99.9,
    size: 'Talla RN',
    reasons: ['Pack de 4 unidades', 'Algodón suave', 'Talla recién nacida'],
  }),
  g('pack-pantalon-media', 'Pantalón pack x2 + medias pack x2', 'ropa', false, {
    price: 101.82,
    size: 'Talla 3 meses',
    pack: true,
    reasons: ['100% algodón'],
  }),
  g('pack-pantalon-babita', 'Pantalón pack x2 + set de babitas x3', 'ropa', false, {
    price: 89.8,
    size: 'Talla 3–6 meses',
    pack: true,
  }),
  g('pack-pijamas-3m', 'Pijama amarillo + pijama rosado', 'ropa', false, {
    price: 119.8,
    size: 'Talla 3 meses',
    pack: true,
  }),
  g('pack-pijamas-rn', 'Pijama puntitos + pijama celeste', 'ropa', false, {
    price: 119.8,
    size: 'Talla RN',
    pack: true,
  }),
  g('pack-pijamas-6m', 'Pijama mar + pijama limones', 'ropa', false, {
    price: 119.8,
    size: 'Talla 6 meses',
    pack: true,
  }),
  g('pijama-x2', 'Pijama pack x2 algodón', 'ropa', false, { price: 99.9, size: 'Talla RN' }),
  g('pack-enterizos-3m', 'Enterizo celeste + enterizo amarillo', 'ropa', false, {
    price: 119.8,
    size: 'Talla 3 meses',
    pack: true,
  }),
  g('pack-enterizos-6m', 'Enterizo verde salvia + enterizo mariquita', 'ropa', false, {
    price: 119.8,
    size: 'Talla 6 meses',
    pack: true,
  }),
  g('pack-enterizos-rn', 'Enterizo rosa helado + enterizo cisne', 'ropa', false, {
    price: 119.8,
    size: 'Talla RN',
    pack: true,
  }),
  g('conjunto-rosa', 'Conjunto rosa', 'ropa', true, { size: 'Talla 3 meses' }),
  g('conjunto-limones', 'Conjunto limones', 'ropa', false, {
    price: 99.9,
    size: 'Talla 3 meses',
    reasons: ['Ideal para días calurosos', 'Incluye 3 piezas'],
  }),
  g('conjunto-celeste', 'Conjunto celeste', 'ropa', false, { price: 109.9, size: 'Talla 3 meses' }),
  g('conjunto-amarillo', 'Conjunto amarillo', 'ropa', true, { size: 'Talla 6 meses' }),
  g('conjunto-flores', 'Conjunto flores', 'ropa', true, { size: 'Talla 6 meses' }),
  g('vestido-azul', 'Vestido azul', 'ropa', true, { size: 'Talla 3 meses' }),
  g('vestido-amarillo', 'Vestido amarillo', 'ropa', true, { size: 'Talla 3 meses' }),
  g('conjunto-flores-rn', 'Conjunto flores 2 piezas', 'ropa', false, { price: 99.9, size: 'Talla RN' }),
  g('basurero', 'Basurero para pañales', 'cuidado', false, {
    price: 129.9,
    reasons: ['Envuelve cada pañal', 'Sella olores', 'Hasta 30 pañales'],
  }),
  g('repuestos', 'Repuestos para basurero de pañales x3', 'cuidado', false, { price: 74.9 }),
  g('casaca', 'Casaca blanca', 'ropa', false, { price: 79.92, size: 'Talla 9 meses' }),
  g('gimnasio', 'Gimnasio musical 3 en 1', 'juego', true),
  g('alfombra', 'Alfombra antigolpes reversible', 'juego', false, { price: 84.9 }),
  g('therapearl', 'Terapia para los pechos 3 en 1', 'cuidado', false, {
    price: 99.9,
    reasons: ['Reusable', 'Libre de BPA y BPS'],
  }),
  g('pack-beige', 'Conjunto beige + medias rosado', 'ropa', false, {
    price: 82.83,
    size: 'Talla 6 meses',
    pack: true,
  }),
  g('ajuar', 'Ajuar rosa bebita', 'ropa', true, { size: 'Talla 0–3 meses' }),
  g('conjunto-verde', 'Conjunto verde', 'ropa', false, { price: 82, size: 'Talla 6–9 meses' }),
];
