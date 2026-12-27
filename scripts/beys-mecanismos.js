// `npm run beys:mecanismos`: leva src/content/mecanismos.js para a ficha de cada bey e para a tabela de docs/jogo/MECANISMOS.md
// (D-254). `--conferir` só avisa se algum documento ficou para trás.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { MECANISMOS } from '../src/content/mecanismos.js';

const raiz = path.join(import.meta.dirname, '..');
const pasta = path.join(raiz, 'pesquisa-bakuten', 'personagens');
const [INICIO, FIM] = ['<!-- mecanismo:inicio (gerado por npm run beys:mecanismos; edite src/content/mecanismos.js) -->', '<!-- mecanismo:fim -->'];
const BASE = { wiki: 'conferido na wiki', ficha: 'vem da ficha da peça, sem confirmação na wiki', anime: 'segue o anime' };
const QUANDO = { escolha: 'antes da rodada, na mão', clutch: 'sozinha, no meio da rodada', giro: 'sozinha, com o giro', inclina: 'quando a bey inclina', mola: 'mola do Engine Gear', ima: 'ímã', lancamento: 'pelo ângulo do lançamento', ricochete: 'na parede', passivo: 'sempre valendo' };
const conta = { recebe: 'giro perdido ao apanhar', firme: 'empurrão recebido', bate: 'dano', joga: 'empurrão dado', gasta: 'gasto de giro', traz: 'tração', corre: 'velocidade', leme: 'curva', apruma: 'volta a ficar de pé', lad: 'giro no fim da rodada' };
const numeros = (m) => Object.entries(conta).filter(([k]) => m[k] && m[k] !== 1).map(([k, n]) => `${n} × ${String(m[k]).replace('.', ',')}`).join(', ') || 'só a ponta';

export function pastas() {
  const achadas = {};
  for (const dono of readdirSync(pasta)) {
    const base = path.join(pasta, dono, 'beyblades');
    if (existsSync(base)) for (const slug of readdirSync(base)) if (existsSync(path.join(base, slug, 'README.md'))) (achadas[slug] ??= []).push({ dono, arquivo: path.join(base, slug, 'README.md') });
  }
  return achadas;
}
const achadas = pastas();
function fichaDe(id) {
  const [slug, dono] = id.split('@');
  const donosComArroba = Object.keys(MECANISMOS).filter((k) => k.startsWith(`${slug}@`)).map((k) => k.split('@')[1]);
  return (achadas[slug] ?? []).find((f) => (dono ? f.dono === dono : !donosComArroba.includes(f.dono)))?.arquivo;
}

const bloco = (m) => [INICIO, '## Mecanismo no jogo (D-254)', '', `**${m.nome}** · muda ${QUANDO[m.tipo]} · ${BASE[m.base]}`.replace('muda mola', 'mola').replace('muda ímã', 'ímã').replace('muda sempre', 'sempre').replace('muda na parede', 'age na parede'), '',
  `- **No brinquedo:** ${m.fato}`, `- **No jogo:** ${m.jogo}`, '', '| Modo | Ponta no piso | Efeito |', '| --- | --- | --- |', ...m.modos.map((x) => `| ${x.nome} | ${x.ponta} | ${numeros(x)} |`), '',
  `Fontes: ${m.fontes.map((f) => (/^http/.test(f) ? `<${f}>` : f)).join(' · ')}`, '', 'Esta seção é o que está valendo; a "Mecânica no jogo" mais abaixo é a proposta da pesquisa. Regras em [MECANISMOS.md](../../../../../docs/jogo/MECANISMOS.md).', FIM].join('\n');

const saidas = [];
for (const [id, m] of Object.entries(MECANISMOS)) {
  const arquivo = fichaDe(id);
  if (!arquivo) throw new Error(`sem ficha para ${id}`);
  const antes = readFileSync(arquivo, 'utf8');
  const i = antes.indexOf('<!-- mecanismo:inicio');
  const corpo = i >= 0 ? antes.slice(0, i) + bloco(m) + antes.slice(antes.indexOf(FIM) + FIM.length) : antes.replace('<!-- auto:fim -->', `<!-- auto:fim -->\n\n${bloco(m)}`);
  if (!corpo.includes(FIM)) throw new Error(`${arquivo} sem o bloco auto`);
  saidas.push([arquivo, antes, corpo]);
}
const geral = path.join(raiz, 'docs', 'jogo', 'MECANISMOS.md');
const doc = readFileSync(geral, 'utf8');
const nome = (id) => `[${id}](${path.relative(path.dirname(geral), path.dirname(fichaDe(id))).replaceAll(path.sep, '/')}/README.md)`;
const tabela = ['| Bey | Mecanismo | Quando muda | O que faz no jogo |', '| --- | --- | --- | --- |', ...Object.entries(MECANISMOS).map(([id, m]) => `| ${nome(id)} | ${m.nome} | ${QUANDO[m.tipo]} | ${m.jogo} |`)].join('\n');
saidas.push([geral, doc, doc.replace(/(<!-- tabela:inicio.*?-->\n)[\s\S]*?(<!-- tabela:fim -->)/, (_, a, b) => `${a}${tabela}\n${b}`)]);

const velhos = saidas.filter(([, a, b]) => a !== b);
if (process.argv.includes('--conferir')) {
  for (const [f] of velhos) console.error(`desatualizado: ${path.relative(raiz, f)}`);
  process.exitCode = velhos.length ? 1 : 0;
} else {
  for (const [f, , texto] of velhos) writeFileSync(f, texto);
  console.log(`${velhos.length} de ${saidas.length} documentos atualizados`);
}
