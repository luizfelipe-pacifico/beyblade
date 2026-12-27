// O que se mexe no modelo 3D quando a ponta muda (D-264). Em mm e graus, nos eixos do modelo: x para a trava da base, y para
// cima, z para a frente. Cada modo diz onde cada peça para, a partir de como ela saiu do Blender; a ordem dos modos é a de
// src/content/mecanismos.js.
//   pivo: em volta de que ponto a peça gira      passa: por onde ela passa no meio da troca (só em cena, volta a zero)
//   desce: quanto o corpo desce para a ponta nova tocar o piso      livre: o eixo deixa de girar com o corpo
//   salta: chega com um estalo      dura: segundos      longe, sobe: quanto a lente recua e sobe (mm) no meio da troca
//   vista: de onde o quadro do painel olha: elevação (graus), distância (m) e altura que ele mira (mm)
const TRES_PONTAS = {
  dura: 0.6, salta: true, longe: 0.15,
  pivo: { nucleo_roda: [0, 5.3, 0] },
  passa: { nucleo_roda: { y: -2.5 } },
  modos: [{}, { nucleo_roda: { gz: 120 } }, { nucleo_roda: { gz: 240 } }],
};
const MIUDA = { el: -38, perto: 0.034, olha: 3.5 }; // a troca é de menos de 1 mm
const COLADA = { nucleo_pino: { y: 1.85 }, nucleo_alavanca: { gy: -26 }, desce: 1.8 };

export const PONTAS_3D = {
  'dranzer-f': TRES_PONTAS,
  'black-dranzer': TRES_PONTAS,
  'dranzer-v2': { dura: 0.38, salta: true, modos: [{}, { base_ponta: { y: 3.1 }, desce: 3 }] },
  'dranzer-s': { dura: 0.55, vista: MIUDA, passa: { base_capa: { y: 1.4 } }, modos: [{}, { base_capa: { y: 1.3, gy: 26 }, desce: 0.6 }] },
  'dranzer-ms': { dura: 0.45, vista: { el: -20, perto: 0.036, olha: 3.6 }, // quase de lado: o que muda é a altura
    salta: true, modos: [COLADA, {}, COLADA, {}] },
  'dranzer-v': { dura: 0.9, longe: 0.6, pivo: { ponta: [0, 6.25, 0] }, passa: { ponta: { y: -17 } }, modos: [{}, { ponta: { gx: 180 } }] },
  'dragoon-v2': {
    dura: 1.1, longe: 1.5, sobe: 17, vista: { el: 14, perto: 0.105, olha: 15 }, pivo: { disco: [0, 15.5, 0] },
    passa: { chip: { y: 48 }, anel: { y: 48 }, disco: { y: 25 } },
    modos: [{ disco: { gx: 180 } }, {}], // sai do molde com o S para cima
  },
  'draciel-v2': {
    dura: 0.5, salta: true, vista: { el: -48, perto: 0.075, olha: 7 }, pivo: { base_esferaA: [0, 9, 8.5], base_esferaB: [0, 9, -8.5] },
    modos: [{}, { base_esferaA: { gx: -90 }, base_esferaB: { gx: 90 } }],
  },
  'draciel-metal-ball-defenser': { dura: 0.8, vista: { el: -66, perto: 0.075, olha: 6 }, modos: [{}, { base_esferaA: { x: 5, y: -1.8 }, base_esferaB: { x: -5, y: -1.8 } }] },
  'driger-f': { dura: 0.35, salta: true, modos: [{}, { base_pesoA: { z: -1.5 }, base_pesoB: { z: 1.5 }, livre: 1 }] },
};

const DE_BAIXO = { el: -36, perto: 0.05, olha: 6.5 };
const DE_CIMA = { el: 32, perto: 0.135, olha: 14 }; // só o lado do giro muda: a bey inteira

export const troca3d = (bey) => { const id = bey?.split('@')[0]; return Object.hasOwn(PONTAS_3D, id) ? PONTAS_3D[id] : null; };
export const vistaDaPonta = (bey) => { const t = troca3d(bey); return t ? t.vista ?? DE_BAIXO : DE_CIMA; };
