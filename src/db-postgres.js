import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

export function abrir() {
  // Sem arquivo .env, usa as variáveis já definidas no ambiente.
  try {
    process.loadEnvFile();
  } catch {}
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não definida. Copie .env.example para .env e rode `npm run db:up`.');
  }
  const url = new URL(process.env.DATABASE_URL);
  return { prisma: new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) }), rotulo: `${url.hostname}:${url.port}${url.pathname}` };
}
