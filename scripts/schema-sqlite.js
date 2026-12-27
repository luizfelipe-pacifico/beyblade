// npm run db:sqlite: gera o schema do SQLite do jogo instalado (D-014, D-266) a partir de prisma/schema.prisma, que é a fonte.
// Também mostra o SQL que falta quando o schema muda: ele vira uma migração nova em prisma/sqlite/migracoes/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const raiz = path.join(import.meta.dirname, '..');

// Mesmos modelos e nomes de coluna; só saem os tipos próprios do PostgreSQL.
export const paraSqlite = (texto) => texto
  .replace(/^\/\/ Schema do banco.*$/m, '// Gerado por scripts/schema-sqlite.js a partir de prisma/schema.prisma. Não edite à mão.')
  .replace(/^\/\/ Toda mudança aqui.*\n/m, '')
  .replace('provider = "postgresql"', 'provider = "sqlite"')
  .replace('"../src/generated/prisma"', '"../../src/generated/prisma-sqlite"')
  .replace(/ @db\.\w+(\(\d+\))?/g, '');

export const lerFonte = () => paraSqlite(readFileSync(path.join(raiz, 'prisma/schema.prisma'), 'utf8'));

if (import.meta.main) {
  mkdirSync(path.join(raiz, 'prisma/sqlite/migracoes'), { recursive: true });
  writeFileSync(path.join(raiz, 'prisma/sqlite/schema.prisma'), lerFonte());
  console.log('prisma/sqlite/schema.prisma atualizado. Mudou alguma tabela? Crie a migração seguinte em prisma/sqlite/migracoes/ (docs/tecnico/DATABASE.md).');
}
