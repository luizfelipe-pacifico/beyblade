// Stickers of the 3D Driger V, with our own lettering and tiger (D-088).
import { arco, KANA, LETRAS, marca, poli, rad, sangria, svg } from './adesivos-bey.js';

const FUNDO = '#d8dbe0';
// The toy has closed letters, without the stencil gaps of the shared alphabet.
const D = [[[0, 0], [0.8, 0], [1, 0.25], [1, 0.75], [0.8, 1], [0, 1], [0, 0], [0.2, 0]]];
const R = [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]], [[0.5, 0.55], [1, 1]]];
const NOME = [...'DRIGER'].map((c) => ({ ...LETRAS, I: [[[0.5, 0], [0.5, 1]]], D, R })[c]);
const LARGURAS = [1, 1, 0.24, 1, 0.95, 1];
const paradas = (l) => l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
const linear = (id, [x1, y1], [x2, y2], cores) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${paradas(cores)}</linearGradient>`;
// Our tiger, roaring to the left with the mane torn by the wind, in a unit circle.
const TIGRE = [
  [[-1, -0.5], [-0.72, -0.34], [-0.42, -0.42], [-0.3, -0.7], [-0.14, -0.44], [0.12, -0.42], [0.26, -0.72], [0.3, -0.36], [0.62, -0.42], [1.05, -0.2], [0.66, -0.24], [0.9, 0], [1.1, 0.3], [0.7, 0.06], [0.5, 0], [0.62, 0.3], [0.38, 0.12], [0.26, 0.2], [0.24, 0.42], [0.06, 0.4], [0.04, 0.62], [-0.18, 0.58], [-0.3, 0.8], [-0.62, 0.66], [-0.8, 0.44], [-0.62, 0.48], [-0.46, 0.36], [-0.5, 0.2], [-0.66, 0.2], [-0.72, 0.34], [-0.84, 0.12], [-1, 0], [-0.92, -0.2]],
  [[-0.84, -0.06], [-0.66, -0.02], [-0.6, 0.08], [-0.76, 0.06]],
  [[-0.62, -0.24], [-0.4, -0.3], [-0.46, -0.16]],
  [[-0.34, -0.14], [-0.12, -0.26], [0.1, -0.22], [-0.1, -0.14], [-0.26, 0]],
  [[-0.32, 0.12], [-0.08, -0.02], [0.18, -0.04], [-0.02, 0.08], [-0.24, 0.26]],
  [[-0.28, 0.4], [-0.06, 0.2], [0.14, 0.14], [0, 0.28], [-0.16, 0.46]],
];

// Letters over an arc, tops outward, read clockwise, each with its own width.
function letreiro(centro, { raio, angulo, abertura, altura }, traco, cor = '#f4f5f8') {
  const folga = 0.3;
  const total = LARGURAS.reduce((a, b) => a + b, 0) + folga * 5;
  let x = 0;
  return NOME.map((g, i) => {
    const w = LARGURAS[i];
    const saida = arco([w < 0.5 ? [[[0.5, 0], [0.5, 1]]] : g], { centro, raio, altura, traco, cor, italico: 0.3 / w, angulo: angulo + abertura / 2 - ((x + w / 2) * abertura) / total, abertura: (w * abertura) / total });
    x += w + folga;
    return saida;
  }).join('');
}

// One half of the ring, in pixels of the photo: the other half repeats the same sheet.
function adesivoAnel({ anel: a }) {
  const [mx, my, , r1] = a.medalha;
  const defs = `<defs>${linear('a', [578, 160], [786, 300], [[0, '#1f5fb0'], [0.35, '#2450a4'], [0.62, '#26388c'], [0.85, '#211d58'], [1, '#1c1848']])}`
    + `${linear('r', [500, 96], [398, 188], [[0, '#d3211f'], [0.42, '#c21d20'], [0.68, '#83181f'], [0.9, '#4a1219'], [1, '#3a0f15']])}`
    + `<radialGradient id="m" cx="0.5" cy="0.46" r="0.54"><stop offset="0" stop-color="#d9e23c"/><stop offset="0.55" stop-color="#bfd424"/><stop offset="0.86" stop-color="#8fb520"/><stop offset="1" stop-color="#6f9a1c"/></radialGradient></defs>`;
  const { em, raio, giro } = a.tigre;
  return svg([561, 235], 268, 2048, FUNDO, defs + poli(a.vermelho, 'url(#r)', sangria('url(#r)')) + poli(a.azul, 'url(#a)', sangria('url(#a)'))
    + poli(a.adesivo_cabeca, '#e9e4da', sangria('#e9e4da')) + poli(a.marca_cabeca, '#38141a') + poli(a.olho, '#e3d62a', sangria('#e3d62a'))
    + letreiro(a.centro, a.letreiro, 3.7) + poli(a.v, '#f0cf22') + marca(TIGRE, em, raio, giro)
    + `<circle cx="${mx}" cy="${my}" r="${r1 + 1}" fill="url(#m)"/><ellipse cx="${mx - 8}" cy="${my + 15}" rx="6" ry="5.4" fill="#fbfde8"/>`);
}

// In millimeters, seen from below: dark band around the dome, blue claws.
function adesivoBase({ base: b }) {
  const E = 40;
  const { raio, abertura, altura } = b.letreiro;
  const l = { raio: raio * E, abertura, altura: altura * E };
  const defs = `<defs><radialGradient id="b" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${15 * E}">${paradas([[0.6, '#1d1a4e'], [0.72, '#221f63'], [0.79, '#22409a'], [0.86, '#1f5fb0'], [1, '#1c66b6']])}</radialGradient></defs>`;
  return svg([0, 0], 15 * E, 2048, FUNDO, `${defs}<circle r="${15.5 * E}" fill="url(#b)"/>${[90, 270].map((angulo) => letreiro([0, 0], { ...l, angulo }, 8.5)).join('')}`);
}

// MG over a burst of light, with two lines of small print.
function adesivoNucleo() {
  const raios = Array.from({ length: 28 }, (_, i) => (i * 360) / 28).map((g) => `<path d="M0 0L${Math.cos(rad(g - 3)) * 110} ${Math.sin(rad(g - 3)) * 110}L${Math.cos(rad(g + 3)) * 110} ${Math.sin(rad(g + 3)) * 110}Z" fill="#f3b48e" opacity="0.5"/>`).join('');
  const riscos = [52, 63].map((y, j) => Array.from({ length: 13 - j * 2 }, (_, i) => `<path d="M${-46 + i * 7.2 + j * 6} ${y}h4.6M${-44 + i * 7.2 + j * 6} ${y - 3}v7" stroke="#d9dad2" stroke-width="1.6"/>`).join('')).join('');
  const letra = (d, x) => `<path transform="translate(${x} -40) skewX(-10)" d="${d}" fill="#efe04a" stroke="#4d4a22" stroke-width="2"/>`;
  return svg([0, 0], 100, 512, '#cf4a35', `<defs><radialGradient id="g"><stop offset="0.35" stop-color="#2c2622"/><stop offset="0.72" stop-color="#8a5638"/><stop offset="1" stop-color="#c2452c"/></radialGradient></defs><circle r="100" fill="url(#g)"/>${raios}<path d="M-78 -46H82L74 72H-66Z" fill="#26211f" opacity="0.8"/>`
    + letra('M0 78V0H24L36 34L48 0H72V78H53V32L41 66H31L19 32V78Z', -66) + letra('M66 0H10L0 12V66L10 78H66V34H34V48H47V62H19V17H66Z', 14) + riscos);
}

// ドライガー
const I = [[[0.85, 0], [0.5, 0.35], [0.05, 0.6]], [[0.52, 0.35], [0.52, 1]]];
const GA = [[[0.05, 0.3], [0.78, 0.3], [0.7, 0.95], [0.52, 0.9]], [[0.4, 0], [0.36, 0.5], [0.05, 1]], [[0.84, 0], [0.9, 0.14]], [[0.97, -0.04], [1.03, 0.1]]];
const [DO, RA, , TRACO] = KANA;
const DIGITOS = {
  6: [[[1, 0], [0.1, 0], [0, 0.12], [0, 1], [1, 1], [1, 0.45], [0, 0.45]]], 2: [[[0, 0], [1, 0], [1, 0.48], [0, 0.55], [0, 1], [1, 1]]], 7: [[[0, 0], [1, 0], [0.4, 1]]],
  0: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]], 4: [[[0.75, 1], [0.75, 0], [0, 0.7], [1, 0.7]]],
};

// Our own drawing of the winged tiger, sitting and roaring in the pose of the toy (units of the sticker art).
function tigre() {
  const P = '#17130c';
  const f = (d, cor, t = 4) => `<path d="${d}" fill="${cor}" stroke="${P}" stroke-width="${t}" stroke-linejoin="round"/>`;
  const l = (d, cor, t = 3) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const [ouro, sombra, claro, laranja, branco, cinza, verde] = ['#d9982e', '#8a6420', '#f0c468', '#d8641c', '#f1f2ef', '#a9aaa6', '#2f5a24'];
  const asaE = f('M205 158L228 205L236 246L262 278L266 222L292 262L306 306L312 402L300 446L262 430L236 392L222 348L218 300L196 262L184 226L188 190Z', ouro) + f('M205 158L228 205L236 246L214 262L196 262L184 226L188 190Z', sombra, 2) + f('M266 222L292 262L306 306L284 318L262 278Z', sombra, 2)
    + f('M222 348L258 342L300 358L312 402L300 446L262 430L236 392Z', laranja, 3) + l('M232 352L290 436M258 348L302 420M236 392L304 380', '#8f3c10') + l('M214 268L232 336', claro, 5);
  const asaD = f('M420 330L446 306L520 286L572 246L640 212L720 190L690 226L652 250L704 260L662 280L612 316L566 340L520 392L470 398L412 432L408 400L440 372Z', ouro) + f('M572 246L640 212L720 190L690 226L652 250L596 276Z', sombra, 2) + f('M596 276L652 250L704 260L662 280L612 316L566 340L548 330Z', sombra, 2)
    + f('M428 350L456 326L502 318L506 372L470 390L438 396Z', laranja, 3) + l('M432 352L500 366M452 330L474 386M480 322L488 378', '#8f3c10') + l('M454 306L528 290L566 262', claro, 5) + l('M412 430L468 396L508 388', claro, 6);
  const cauda = f('M520 470Q560 474 592 446Q624 432 644 452Q662 486 640 530Q622 556 598 566Q576 566 576 548Q606 536 620 506Q632 474 610 462Q588 462 560 484L520 494Z', ouro) + l('M596 452L602 470M622 446L618 466M646 470L628 474M644 506L624 500M624 540L606 528', P) + f('M598 566Q576 566 576 548L594 540L608 556Z', '#efe3c0', 3)
    + f('M500 470L520 424L560 406L540 446L516 482Z', claro);
  const atras = f('M462 470L504 440L522 500L520 560L540 610L558 636L548 654L500 656L492 600L470 560Z', cinza) + l('M506 500L488 520M518 540L496 552M524 580L504 588', verde, 6) + f('M456 520L484 498L478 570L462 582Z', ouro, 3);
  const corpo = f('M296 420L330 396L470 404L492 440L480 500L440 540L330 520L300 480L282 462Z', cinza) + l('M318 470Q360 508 410 498M330 446Q370 476 420 460', '#6f706c', 4);
  const pernaE = f('M308 488L352 500L372 520L380 610L388 640L366 662L296 664L282 648L306 622L326 612Z', branco) + l('M322 520L346 512M326 548L352 540M336 574L362 570', verde, 6) + l('M304 636Q310 650 304 662M328 630Q336 646 330 662M352 628Q362 646 358 660', '#5c5d58', 4);
  const pernaD = f('M412 442L456 424L486 434L480 480L462 530L450 580L470 612L510 630L514 656L496 676L400 682L372 668L372 636L392 610L394 540L400 480Z', branco) + l('M480 466L446 482M474 494L436 512M462 522L432 540M452 556L426 572', verde, 6) + l('M400 634Q408 660 400 680M430 626Q444 652 436 680M464 626Q482 648 474 678M494 632Q506 648 502 668', '#5c5d58', 4);
  const cabeca = f('M306 330L300 306L322 316L334 294L352 304L372 284L388 296L418 288L426 306L448 316L440 340L452 356L432 372L436 396L414 412L396 444L366 474L340 468L318 440L306 420L312 398L298 384L310 366L296 350Z', branco) + f('M306 420L318 440L340 468L366 474L396 444L372 450L346 440L330 424Z', cinza, 2)
    + l('M384 298L406 310M398 290L424 306M388 314L416 326M330 316L344 332M318 340L336 350M312 372L330 372M420 340L402 344M424 362L404 360', verde, 6)
    + f('M322 222L340 248L364 292L366 312L394 336L410 346L436 330L416 358L388 354L352 316L346 282L328 256Z', claro, 3) + l('M334 354L356 362M384 372L404 368', P, 6) + f('M334 356L352 362L342 368Z', '#e8d23a', 2) + f('M386 374L402 370L396 380Z', '#e8d23a', 2)
    + f('M346 382L370 368L394 378L402 398L390 426L366 446L352 436L344 408Z', '#8d1426', 3) + f('M354 420L372 408L388 418L368 440Z', '#e0707c', 2) + f('M350 384L360 382L357 402Z', '#fff', 2) + f('M384 378L396 382L386 402Z', '#fff', 2) + f('M356 374L370 364L382 374L370 382Z', '#3b2a26', 2) + f('M352 438L366 446L368 468L354 462Z', ouro, 2);
  return `<g transform="scale(0.349) translate(-422 -413)">${cauda + atras + asaE + corpo + pernaE + pernaD + asaD + cabeca}</g>`;
}

// Yellow disc with the notches of the toy, the number on top and the name below.
function adesivoChip() {
  const passos = (r, a0, a1) => Array.from({ length: 13 }, (_, i) => rad(a0 + ((a1 - a0) * i) / 12)).map((a) => [Math.cos(a) * r, -Math.sin(a) * r]);
  const contorno = [...passos(102, 54, 126), ...passos(96, 127, 215), ...passos(103, 216, 236), ...passos(96, 237, 303), ...passos(103, 304, 324), ...passos(96, 325, 413)];
  const kana = [DO, RA, I, GA, TRACO].map((g, i) => g.map((t) => `<polyline points="${t.map(([x, y]) => `${((i - 2.5) * 13.4 + x * 11).toFixed(1)},${((y - 0.5) * 11.5 - Math.abs(i - 2) ** 2 * 1.3).toFixed(1)}`).join(' ')}" fill="none" stroke="#0d2233" stroke-width="2.4"/>`).join('')).join('');
  return svg([0, 0], 128, 1024, '#1b88c8', `<circle r="130" fill="#1b88c8"/>${poli(contorno, '#f6d412', 'stroke="#101410" stroke-width="4"')}`
    + tigre()
    + arco([...'627074'].map((d) => DIGITOS[d]), { centro: [0, 0], raio: 113, angulo: 90, abertura: 37, altura: 10, traco: 2.4, cor: '#0d2233', italico: 0, folga: 0.35 })
    + `<g transform="translate(0 113)">${kana}</g>`);
}

export default {
  fera: 'driger', // the generator always reads a sheet; this chip has its own drawing
  ajuste: (texto) => texto,
  adesivos: (ficha) => ({ anel: adesivoAnel(ficha), base: adesivoBase(ficha), nucleo: adesivoNucleo(), chip: adesivoChip() }),
};
