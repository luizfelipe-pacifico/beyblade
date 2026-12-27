// Banco do jogo instalado (D-014, D-266): um arquivo na pasta de dados do usuário, sem Docker.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from './generated/prisma-sqlite/client.ts';

const PASTA = path.join(import.meta.dirname, '..', 'prisma', 'sqlite', 'migracoes');

// `user_version` guarda quantas migrações o arquivo já recebeu. Cada uma entra inteira ou não entra, e um banco com
// dados é copiado antes: uma versão nova do jogo nunca pode custar o histórico de ninguém.
export function migrar(arquivo, pasta = PASTA) {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  const existia = existsSync(arquivo);
  const db = new DatabaseSync(arquivo);
  try {
    const versao = db.prepare('PRAGMA user_version').get().user_version;
    const todas = readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort();
    if (existia && versao > 0 && versao < todas.length) copyFileSync(arquivo, `${arquivo}.antes-da-${versao + 1}`);
    todas.slice(versao).forEach((nome, i) => {
      db.exec('BEGIN');
      try {
        db.exec(readFileSync(path.join(pasta, nome), 'utf8'));
        db.exec(`PRAGMA user_version = ${versao + i + 1}`);
        db.exec('COMMIT');
      } catch (erro) {
        db.exec('ROLLBACK');
        throw new Error(`Migração ${nome} falhou`, { cause: erro });
      }
    });
    return Math.max(versao, todas.length);
  } finally {
    db.close();
  }
}

export function abrir(arquivo) {
  migrar(arquivo);
  return { prisma: new PrismaClient({ adapter: new PrismaLibSql({ url: pathToFileURL(arquivo).href }) }), rotulo: 'SQLite' };
}
