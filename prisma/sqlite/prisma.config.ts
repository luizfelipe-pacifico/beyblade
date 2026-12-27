import { defineConfig } from 'prisma/config';

// Só para gerar o client do SQLite e o SQL das migrações; o jogo aplica as migrações sozinho (src/db-sqlite.js).
export default defineConfig({ schema: 'schema.prisma', datasource: { url: 'file:./rascunho.db' } });
