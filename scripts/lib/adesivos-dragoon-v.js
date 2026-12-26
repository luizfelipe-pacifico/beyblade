// Stickers of the 3D Dragoon V, with our own lettering and dragon (D-088).
import { arco, LETRAS, poli, rad, sangria, svg } from './adesivos-bey.js';

const N = [[[0, 1], [0, 0], [1, 0], [1, 1]]]; // the last letter is a tall lowercase n
const M = [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.5, 0], [0.5, 1]]];
const NOME = [...[...'DRAGOO'].map((c) => LETRAS[c]), N];
const CREME = '#f4d9b4';
const linear = (id, [x1, y1], [x2, y2], cores) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cores.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

// In pixels of the photo the ring was traced on.
function adesivoAnel({ anel: a }) {
  const { centro: c } = a;
  const defs = `<defs>${linear('a', [528, 36], [692, 170], [[0, '#26206f'], [0.3, '#1d4590'], [0.62, '#0f6aa8'], [1, '#067bb4']])}`
    + `${linear('r', [448, 202], [580, 178], [[0, '#741512'], [0.3, '#a01512'], [0.6, '#cf1813'], [1, '#dd2a22']])}`
    + `${linear('s', [775, 290], [826, 400], [[0, '#541614'], [0.25, '#6a1714'], [0.6, '#a81712'], [1, '#d81c14']])}</defs>`;
  const garra = poli(a.azul, 'url(#a)', sangria('url(#a)')) + poli(a.verde, '#1e7a3f', sangria('#1e7a3f')) + poli(a.marca, '#dcd61c');
  const um = poli(a.vermelho_1, 'url(#r)', sangria('url(#r)')) + poli(a.tarja, '#56140f', sangria('#56140f')) + poli(a.creme, '#efe2bd')
    + arco(NOME, { centro: c, ...a.letreiro, traco: 2.5, cor: CREME, italico: 0.1, folga: 0.3 })
    + poli(a.vermelho_2, 'url(#s)', sangria('url(#s)')) + arco([M, LETRAS.G], { centro: c, ...a.letreiro_mg, traco: 2.4, cor: CREME, italico: 0.1, folga: 0.25 });
  const giro = (corpo, g) => `<g transform="rotate(${g} ${c[0]} ${c[1]})">${corpo}</g>`;
  return svg(c, 430, 2048, '#e9e5d8', defs + [0, 180].map((g) => giro(um, g)).join('') + [0, 90, 180, 270].map((g) => giro(garra, g)).join(''));
}

// In millimeters, seen from below: dark at the gap between two stickers, light beside the clip.
function adesivoBase({ base: b }) {
  const E = 40; // units per millimeter
  const [r0, r1] = b.adesivo.map((v) => v * E);
  const cores = [[0, '#1d1a6c'], [0.3, '#1f2a86'], [0.62, '#0f62a6'], [1, '#0786bb']];
  const p = (r, a) => [Math.cos(rad(a)) * r, -Math.sin(rad(a)) * r];
  const passos = (a, z) => Array.from({ length: 25 }, (_, i) => a + ((z - a) * i) / 24);
  const setor = [...passos(4, 90).map((a) => p(r1 + 12, a)), ...passos(90, 4).map((a) => p(r0 - 12, a))].map((q) => q.map((v) => v.toFixed(2)).join(',')).join(' ');
  const { meio, abertura } = b.letreiro;
  const l = { abertura, raio: b.letreiro.raio * E, altura: b.letreiro.altura * E };
  const um = `<polygon points="${setor}" fill="url(#b)"/>`;
  const nome = (angulo) => arco(NOME, { centro: [0, 0], ...l, angulo, traco: 7.6, cor: '#f1f3f4', italico: 0.1, folga: 0.3 });
  const metade = `${um}<g transform="scale(-1 1)">${um}</g>${nome(meio)}${nome(180 - meio)}`;
  const defs = `<defs>${linear('b', [40, -500], [440, -216], cores)}</defs>`;
  return svg([0, 0], 13.4 * E, 2048, '#e9e5d8', `${defs}<g transform="rotate(${b.clipe})">${metade}<g transform="rotate(180)">${metade}</g></g>`);
}

// メタルウェイト
const KATA = [
  [[[0.85, 0], [0.5, 0.65], [0.1, 1]], [[0.25, 0.3], [0.8, 0.75]]],
  [[[0.35, 0], [0.05, 0.45]], [[0.3, 0.2], [0.9, 0.2], [0.7, 0.7], [0.25, 1]], [[0.35, 0.45], [0.7, 0.7]]],
  [[[0.3, 0.05], [0.3, 0.7], [0.05, 1]], [[0.6, 0], [0.6, 0.95], [1, 0.6]]],
  [[[0.5, 0], [0.5, 0.2]], [[0.1, 0.5], [0.1, 0.22], [0.9, 0.22], [0.75, 0.75], [0.35, 1]]],
  [[[0.2, 0.45], [0.8, 0.45]], [[0.5, 0.45], [0.5, 1]], [[0.1, 1], [0.9, 1]]],
  [[[0.85, 0], [0.5, 0.4], [0.05, 0.6]], [[0.55, 0.4], [0.55, 1]]],
  [[[0.35, 0], [0.35, 1]], [[0.35, 0.35], [0.85, 0.6]]],
];
const MW = {
  ...LETRAS, T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], L: [[[0, 0], [0, 1], [1, 1]]], M: [[[0, 1], [0, 0], [0.5, 0.6], [1, 0], [1, 1]]], I: [[[0.5, 0], [0.5, 1]]],
  W: [[[0, 0], [0.2, 1], [0.5, 0.35], [0.8, 1], [1, 0]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
};
function adesivoNucleo() {
  const linha = (glifos, x, y, w, h, passo, traco, cor) => glifos.map((g, i) => g.map((t) => `<polyline points="${t.map(([u, v]) => `${(x + i * passo + u * w - v * h * 0.12).toFixed(1)},${(y + v * h).toFixed(1)}`).join(' ')}" fill="none" stroke="${cor}" stroke-width="${traco}"/>`).join('')).join('');
  const letra = (l, x) => `<path transform="translate(${x} -46) skewX(-10)" d="${l}" fill="#c8202a"/>`;
  return svg([0, 0], 100, 512, '#2c5f9c', '<circle r="82" fill="#efefe9"/>'
    + letra('M0 48V0H18L30 24L42 0H60V48H45V20L34 42H26L15 20V48Z', -58) + letra('M0 0H15L19 28L29 4H38L48 28L52 0H67L56 48H42L33.500 26L25 48H11Z', 8)
    + linha(KATA, -56, 12, 13, 14, 16.5, 2.6, '#1c1c50') + linha([...'METAL WEIGHT'].map((c) => MW[c] ?? []), -46, 34, 6.2, 11, 7.9, 2.2, '#1c1c50'));
}

// Our own drawing of the dragon in the pose of the toy, in pixels of the same photo as the ring.
function adesivoDragao() {
  const c = [559.7, 421.3];
  const P = '#0d1524';
  const f = (d, cor, t = 2) => `<path d="${d}" fill="${cor}" stroke="${P}" stroke-width="${t}" stroke-linejoin="round"/>`;
  const l = (d, cor, t = 1.4) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${t}" stroke-linecap="round"/>`;
  const [azul, claro, escuro, ventre, laranja, asa, cinza] = ['#1f3f8f', '#3567b8', '#17265f', '#6d9a80', '#c8591b', '#dfe3d6', '#8f9fae'];
  const fundo = f('M498 341Q556 298 618 340L612 349L632 371L640 366Q676 424 638 487L631 480L616 495L600 519Q548 536 492 505L500 500L488 491Q428 432 487 357L502 351L496 346Z', '#ecd70c', 3.4);
  const rabo = f('M600 392L617 389L615 397L623 404L618 411L621 421L614 426L612 436L603 439L598 449L587 446L576 452L578 430L596 420Z', escuro)
    + f('M508 408L494 414L488 409L484 417L476 418L475 426L468 429L470 437L463 441L467 449L461 455L469 461L470 469L482 466L497 470L506 462L496 457Q480 452 482 437Q487 424 508 424Z', escuro);
  const asas = f('M497 409Q466 396 461 378Q461 353 473 348Q483 349 488 358Q499 367 491 375Q499 390 499 404Z', asa, 1.6)
    + l('M470 354Q465 380 492 402', cinza, 3) + l('M478 353Q474 378 496 400', cinza, 3) + l('M486 361Q482 380 498 398', cinza, 3)
    + f('M560 368Q560 341 583 328L590 334Q596 328 607 326L608 336Q604 352 594 366L621 347Q622 366 606 380L618 380Q606 398 588 400L580 392L568 390Z', asa, 1.6)
    + l('M567 366Q568 346 582 335', '#4e6f9e', 4) + l('M573 380Q576 350 600 334', cinza, 5) + l('M584 386Q602 372 616 356', cinza, 2.6) + l('M590 394Q602 390 612 384', cinza, 2.4) + l('M578 372Q584 364 590 350', '#33465c', 2.4);
  const crista = ['M514 346L519 333L521 348Z', 'M522 342L539 325L538 339Z', 'M536 335L555 322L550 336Z', 'M548 335L572 322L562 338Z'].map((d) => f(d, claro, 1.4)).join('');
  const corpo = f('M507 366Q505 352 517 346Q530 333 551 335Q568 338 569 356Q568 372 566 384Q574 404 566 428Q563 452 552 463Q528 462 516 446Q511 428 520 405Q532 384 550 370Q557 358 546 354Q534 354 524 366Q519 380 510 388L503 384Q500 376 507 366Z', azul)
    + f('M553 365Q560 372 556 386Q541 412 536 438Q536 452 544 462Q526 460 516 446Q511 428 520 405Q532 384 553 365Z', ventre, 1.4)
    + ['M543 377L556 383', 'M534 386L551 395', 'M526 396L545 406', 'M520 407L540 419', 'M516 420L537 432', 'M515 435L536 444'].map((d) => l(d, '#2e4d44')).join('')
    + l('M526 346Q540 338 554 341Q563 346 563 358', claro, 4) + l('M563 392Q565 412 556 436', claro, 4)
    + f('M503 384L509 391L516 380L527 370L518 368L510 376Z', '#9aa9b4', 1.2) + l('M511 362L517 360', '#d8261c', 2.4) + l('M507 372L503 392', '#b7862c', 1.4);
  const bracos = f('M494 407L510 401L526 403L519 416L505 420L495 416Z', escuro) + f('M563 400L573 402L581 418L594 402L603 404L590 424L603 429L596 441L575 443L566 430Z', escuro)
    + f('M583 422L593 420L606 431L592 440L574 443L588 434Z', '#c4cdd4', 1.2);
  const pernas = f('M487 455Q484 438 504 432Q521 434 527 451L522 460L506 466L500 478L488 487L486 474L494 463Z', '#3c5a5c') + f('M488 457Q490 439 506 436Q518 439 520 455Q505 462 488 457Z', laranja, 1.4) + l('M501 440Q498 449 500 458', '#7f330d') + l('M511 439Q510 448 512 457', '#7f330d')
    + f('M553 430Q571 432 582 446L596 450Q598 466 597 478L603 494L616 500L606 505L592 504L595 492L590 477Q572 480 560 468Q549 452 553 430Z', '#3c5a5c') + f('M553 432Q566 438 568 452L571 467L562 470Q548 454 553 432Z', laranja, 1.4) + l('M553 446L566 445', '#7f330d') + l('M556 457L569 455', '#7f330d')
    + ['M486 474L470 473L464 479L474 480Z', 'M486 477L468 485L467 491L478 486Z', 'M490 480L476 488L474 493L484 489Z', 'M592 502L593 512L587 522L598 514Z', 'M600 503L602 520L605 530L609 516Z', 'M608 502L616 515L623 527L620 511Z', 'M613 499L624 508L628 516L624 503Z'].map((d) => f(d, '#e3e6e2', 1.2)).join('');
  return svg(c, 135.1, 1024, '#117a37', fundo + rabo + asas + crista + corpo + bracos + pernas);
}

export default {
  fera: 'dragoon', // the generator always reads a sheet; this chip has its own drawing
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(), chip: adesivoDragao() }),
};
