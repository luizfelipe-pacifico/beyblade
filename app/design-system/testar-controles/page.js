import { Teste } from './teste';

export const metadata = { title: 'Testar controles' };

export default async function Page({ searchParams }) {
  const { tipo } = await searchParams;
  return <Teste tipo={tipo ?? null} />;
}
