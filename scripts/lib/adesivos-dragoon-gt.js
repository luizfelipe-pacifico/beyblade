// Stickers of the 3D Dragoon GT, after the photos, with our own lettering and dragon (D-088).
import padrao, { adesivoChip, marca } from './adesivos-bey.js';
import { folha, forma, giros, letreiro, linear, radial } from './adesivos-mm.js';

const BRANCO = '#efeae3', AZUL = '#1f56ae', VERMELHO = '#c01f26', VERDE = '#1c7a3c';
const bola = ([x, y, r], cor) => `<circle cx="${x}" cy="${-y}" r="${r}" fill="${cor}"/>`;
// Flying mark of the dragon, in a unit circle (y down).
const VOO = [[[-0.3, -1], [0.22, -0.3], [0.12, 0.2], [0.55, 1], [-0.12, 0.35], [-0.12, -0.2]], [[0.7, -0.55], [0.16, 0.12], [-0.6, 0.85], [-0.14, -0.05]], [[-0.75, -0.35], [-0.1, -0.12], [-0.1, 0.12]]];

function anel({ anel: { adesivos: a, escala: k } }) {
  const mm = (l) => l.map(([x, y]) => [x * k, y * k]);
  const um = forma(mm(a.azul), AZUL, 0.4) + forma(mm(a.g), BRANCO, 0) + bola(a.gancho.map((v) => v * k), AZUL) + forma(mm([[15.0, 13.6], [16.1, 14.3], [16.2, 13.5], [15.4, 12.9]]), AZUL, 0)
    + forma(mm(a.vermelho), 'url(#v)', 0.4) + marca(VOO, [a.marca.em[0] * k, -a.marca.em[1] * k], a.marca.raio, -12).replace(' fill-rule="evenodd"', '') + forma(mm(a.tira), VERMELHO, 0.3) + forma(mm(a.verde), VERDE, 0.3)
    + letreiro('DRAGOON', { ...a.letreiro, traco: 0.13, cor: BRANCO }) + letreiro('GT', { ...a.gt, traco: 0.24, cor: BRANCO });
  return folha(23.5, BRANCO, radial('v', 20, [[12.5, '#7c161b'], [15, '#a81c22'], [18.5, '#d0252b']]) + giros(um, [0, 90, 180, 270]));
}

// Seen from below.
function base({ base: b }) {
  const pol = (l) => l.map(([v, r]) => [v + b.asa_giro, r]).map(([v, r]) => [Math.cos((v * Math.PI) / 180) * r, Math.sin((v * Math.PI) / 180) * r]);
  const { adesivos: a, faixa: [r0, r1, ab] } = b;
  const setor = [...Array.from({ length: 21 }, (_, i) => [45 - ab + (2 * ab * i) / 20, r1]), ...Array.from({ length: 21 }, (_, i) => [45 + ab - (2 * ab * i) / 20, r0])].map(([v, r]) => [Math.cos((v * Math.PI) / 180) * r, Math.sin((v * Math.PI) / 180) * r]);
  const [ponta, cauda] = [pol([[3, 21]])[0], pol([[51, 16]])[0]];
  const um = forma(pol(a.asa), 'url(#a)', 0.4) + forma(pol(a.cunha), BRANCO, 0) + letreiro('G', { ...a.g, angulo: a.g.angulo + b.asa_giro, traco: 0.45, cor: BRANCO })
    + letreiro('DRAGOON', { ...a.letreiro, angulo: a.letreiro.angulo + b.asa_giro, traco: 0.12, cor: BRANCO })
    + forma(setor, '#dc2626', 0.3) + letreiro('DRAGOON', { ...b.letreiro, angulo: 45, traco: 0.22, cor: BRANCO });
  return folha(22.5, BRANCO, linear('a', ponta, cauda, [[0, '#1d92d2'], [0.55, '#1c74bd'], [1, '#1a3f92']]) + giros(um, [0, 90, 180, 270]));
}

export default {
  fera: 'dragoon',
  ajuste: padrao.ajuste,
  adesivos: (ficha, arte) => ({ anel: anel(ficha), base: base(ficha), chip: adesivoChip(arte, { aro: '#27409f' }) }),
};
