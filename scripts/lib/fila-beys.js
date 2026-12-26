// Which bey comes next (D-093): free, with photos, and close to what is ready: the beys of the same
// generation share the weight disk, the engine gear and the kind of base.
const ORDEM = ['engine-gear', 'magnacore', 'spin-gear', '4-layer', 'hms'];
// A session with Chrome captures its own photos: it leaves the beys that already have them to the others.
export function proxima(beys, { chrome = false } = {}) {
  return beys.filter((b) => !b.pronta && !b.dono && (chrome || b.fotos > 0))
    .sort((a, b) => (chrome ? (a.fotos > 0) - (b.fotos > 0) : 0) || ORDEM.indexOf(a.sistema) - ORDEM.indexOf(b.sistema) || b.fotos - a.fotos || a.slug.localeCompare(b.slug))[0] ?? null;
}
