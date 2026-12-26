// Vagas do Blender entre todos os terminais (D-100, D-105): cada um usa de 1 a 2 GB e, com várias sessões gerando
// juntas, o sistema ficou sem memória e derrubou o servidor do jogo. A primeira vaga é sempre de alguém; as
// outras só abrem com memória livre. Quem chegou primeiro entra primeiro, um personagem por vaga.
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { freemem } from 'node:os';
import { join } from 'node:path';

export const VAGAS = 3;
const LIVRE = 2 * 2 ** 30; // memória para abrir mais uma vaga
const ASSENTAR = 25000; // ms: o Blender que acabou de entrar ainda não pegou a memória dele

const pidDe = (dono) => Number.parseInt(dono, 10);
const vivo = (dono) => {
  try {
    process.kill(pidDe(dono), 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};

// Tenta pegar uma vaga. Devolve null se pegou, ou quem está com ela. `dono` começa pelo pid.
export function tentarVez(arquivo, dono = process.pid) {
  const eu = String(dono);
  try {
    writeFileSync(arquivo, eu, { flag: 'wx' });
    return null;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
  let outro;
  try {
    outro = readFileSync(arquivo, 'utf8');
  } catch {
    return '?'; // soltaram agora: tenta de novo na próxima volta
  }
  if (outro === eu) return null;
  if (pidDe(outro) > 0 && !vivo(outro)) rmSync(arquivo, { force: true }); // quem pegou foi fechado à força
  return outro || '?';
}

export function soltarVez(arquivo, dono = process.pid) {
  try {
    if (readFileSync(arquivo, 'utf8') === String(dono)) rmSync(arquivo, { force: true });
  } catch {
    // já não existe
  }
}

// Senha de quem espera, por ordem de chegada: sem ela, quem gerava de novo passava na frente de quem já esperava.
export function tirarSenha(arquivo, dono = process.pid, agora = Date.now()) {
  const fila = `${arquivo}.fila`;
  mkdirSync(fila, { recursive: true });
  const senha = join(fila, `${String(agora).padStart(15, '0')}-${dono}`);
  writeFileSync(senha, '');
  return senha;
}

// O primeiro da fila que ainda está rodando.
export function primeiroDaFila(arquivo) {
  const fila = `${arquivo}.fila`;
  for (const nome of readdirSync(fila).sort()) {
    const dono = nome.slice(nome.indexOf('-') + 1);
    if (vivo(dono)) return dono;
    rmSync(join(fila, nome), { force: true });
  }
  return null;
}

const vagas = (arquivo) => Array.from({ length: VAGAS }, (_, i) => (i ? `${arquivo}.${i + 1}` : arquivo));

// Pega a primeira vaga livre: null se não deu, ou o arquivo dela.
export function pegarVaga(arquivo, dono, { livre = freemem(), agora = Date.now() } = {}) {
  const ocupadas = vagas(arquivo).flatMap((v) => {
    try {
      if (vivo(readFileSync(v, 'utf8'))) return [agora - statSync(v).mtimeMs];
      rmSync(v, { force: true });
    } catch {
      // vaga livre
    }
    return [];
  });
  if (ocupadas.length && (livre < LIVRE || Math.min(...ocupadas) < ASSENTAR)) return null;
  return vagas(arquivo).find((v) => tentarVez(v, dono) === null) ?? null;
}

let pedidos = 0;

// Espera uma vaga e devolve a função que a solta.
export async function esperarVez(arquivo, { pausa = 3000, avisar = () => {}, livre } = {}) {
  const dono = `${process.pid}-${++pedidos}`;
  const senha = tirarSenha(arquivo, dono);
  let vaga = null;
  const soltar = () => {
    rmSync(senha, { force: true });
    if (vaga) soltarVez(vaga, dono);
  };
  process.on('exit', soltar);
  for (let avisado = false; ; avisado = true) {
    if (primeiroDaFila(arquivo) === dono) vaga = pegarVaga(arquivo, dono, { livre: livre?.() });
    if (vaga) break;
    if (!avisado) avisar();
    await new Promise((r) => setTimeout(r, pausa));
  }
  rmSync(senha, { force: true });
  return () => {
    process.off('exit', soltar);
    soltar();
  };
}
