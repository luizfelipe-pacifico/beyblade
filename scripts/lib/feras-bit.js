// Which bit chip art each bey uses (D-092). The texture is square and the sticker fills RAIO_CHIP of it,
// the same proportion the 3D model expects (adesivoChip in adesivos-bey.js).
export const LADO_CHIP = 1024;
export const RAIO_CHIP = 123 / 128;

// Sheets of the beys + chips that have art → { <bey>: <chip> }. Several beys may share a chip.
export function chipsDasBeys(fichas, prontos) {
  const tem = new Set(prontos);
  return Object.fromEntries(fichas
    .map((f) => [f.id, f.pecas?.bit_chip?.split('/').pop()])
    .filter(([, chip]) => tem.has(chip))
    .sort(([a], [b]) => a.localeCompare(b)));
}
