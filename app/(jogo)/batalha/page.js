import { BattleScreen } from '@/components/game/battle-screen';
import beys from '@/content/beys.generated.json';
import { sortearBey } from '@/content/sorteio';
import { limparRegras } from '@/game/regras';

const texto = (v) => (typeof v === 'string' && v ? v : undefined);
const MODOS = new Set(['versus', 'cpu', 'arcade', 'treino']);
const inteiro = (v, min, max, padrao) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) && n >= min && n <= max ? n : padrao;
};

// b1/b2 = "aleatoria": sorteada no servidor, para a bey não mudar entre o HTML e a hidratação (D-047).
// Contrato com a seleção (D-023, D-035): /batalha?p1&p2[&b1&b2][&arena][&cpu=2][&modo&etapa&cpuNivel], mais as regras que
// fogem do padrão (D-162). Na partida de três beys, b1 e b2 trazem as três separadas por vírgula (D-163).
export default async function BatalhaPage({ searchParams }) {
  const busca = await searchParams;
  const { p1, p2, b1, b2, arena, cpu, modo, etapa, cpuNivel, aula } = busca;
  const regras = limparRegras(['versus', 'cpu'].includes(modo ?? (cpu === '2' ? 'cpu' : 'versus')) ? busca : {});
  const bey = (p, b) => (regras.beys === '3' ? texto(b) : sortearBey(beys, texto(p), texto(b)));
  return (
    <>
      <h1 className="sr-only">Batalha</h1>
      <BattleScreen
        p1={texto(p1)}
        p2={texto(p2)}
        b1={bey(p1, b1)}
        b2={bey(p2, b2)}
        regras={regras}
        arena={texto(arena)}
        cpu={cpu === '2'}
        modo={MODOS.has(modo) ? modo : cpu === '2' ? 'cpu' : 'versus'}
        aula={modo === 'treino' && aula === '1'}
        etapa={inteiro(etapa, 0, 20, 0)}
        cpuNivel={inteiro(cpuNivel, 1, 5, 3)}
      />
    </>
  );
}
