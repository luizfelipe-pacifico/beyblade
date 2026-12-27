'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from 'cn';
import { roster, retrato, cardBlader, LINHAS_DA_GRADE } from '@/content/roster';
import { ps1Beast, ps1Portrait } from '@/content/ps1';
import { clipeDaEtapa, viradaDoLado } from '@/content/personagens-3d';
import { Personagem3D } from './personagem-3d';
import generated from '@/content/beys.generated.json';
import { beysByCharacter, comEmprestadas } from '@/game/bey-options';
import { activeSlot, battleQuery, cardCount, createSelect, defaultStages, isRandomCard, NO_TRIO, opcoesDeBey, reduceSelect } from '@/game/select-state';
import { CENARIOS, ROM_STADIUMS } from '@/content/cenarios';
import { useCards, usePs1Data, useRomData } from '@/hooks/use-arquivos';
import { useSelectInput } from '@/hooks/use-select-input';
import { selectFeedback } from '@/game/select-feedback';
import { playVoice, uiSounds } from '@/audio/ui-sounds';
import { BeyCarousel, BeyTop } from './bey-carousel';
import { cenario3d } from '@/content/arenas-3d';
import { aquecer } from '@/game/preparar';
import { Arte, Girando, TelaCarregando } from './carregando';
import { Emblema } from './emblema';
import { FaixaTitulo } from './faixa-titulo';
import { FichaBlader } from './ficha-blader';
import { StageSelect } from './stage-select';
import { WalkIn } from './walk-in';
import { ControlHint } from './pad-glyph';
import './select.css';

// Cenários do anime primeiro (D-039), depois os estádios do GBA; a Aleatória entra no fim.
const ARENAS = [...CENARIOS.map((c) => c.slug), ...defaultStages(ROM_STADIUMS)];

// Câmera da seleção, um pouco mais longe que a do corpo: o cabelo do Kai e do Lee passa do quadro normal (D-133).
const QUADRO = { ossos: ['ball_l', 'ball_r'], acima: 0.9, distancia: 5, subir: 0 };

// Expressão do retrato do PS1 em cada etapa: parado escolhendo, falando no carrossel, comemorando ao travar.
const POSE = { character: 'normal', bey: 'fala', ready: 'comemora' };

// Seleção estilo Street Fighter (D-023): cards do elenco no centro, o personagem de corpo inteiro de cada lado
// e, ao escolher, o carrossel das beys dele em cima da figura. Depois, arena e entrada; onBattle(query) navega.
export function CharacterSelect({ onBattle, onExit, mode = 'versus', trio = false }) {
  const romData = useRomData();
  const ps1 = usePs1Data();
  const cards = useCards();
  const beysOf = useMemo(() => { const g = beysByCharacter(generated, roster); return trio ? comEmprestadas(g, roster) : g; }, [trio]);
  const [s, setS] = useState(() => createSelect({ characters: roster, beysOf: (slug) => beysOf[slug], rows: LINHAS_DA_GRADE, mode, trio, stages: ARENAS }));

  // Estado em ref para calcular o próximo na hora e tocar o retorno (som, flash) uma vez por ação.
  const sRef = useRef(s);
  const [flash, setFlash] = useState([0, 0]);
  const [banner, setBanner] = useState(0);
  const aplicar = useCallback((proximo, acao) => {
    const anterior = sRef.current;
    if (proximo === anterior) return;
    sRef.current = proximo;
    setS(proximo);
    for (const e of selectFeedback(anterior, proximo, acao)) {
      uiSounds[e.som]?.();
      if (e.voz) playVoice(`/audio/tts/${e.voz}/selecao.wav`);
      if (e.rugido) {
        const arte = roster.find((c) => c.slug === e.rugido)?.arteFera;
        if (arte) playVoice(`/audio/feras/${arte}/rugido.wav`, 0.7);
      }
      if (e.flash) setFlash((f) => f.map((v, i) => (i === e.vaga ? v + 1 : v)));
      if (e.banner) setBanner((b) => b + 1);
    }
  }, []);
  const agir = useCallback((jogador, acao) => aplicar(reduceSelect(sRef.current, jogador, acao), acao), [aplicar]);
  useSelectInput(agir, s.phase !== 'done');

  useEffect(() => {
    if (s.exit) onExit?.();
  }, [s.exit, onExit]);

  // Enquanto se escolhe a arena, os modelos da luta já vêm vindo (D-150); a arena só depois de o cursor parar nela.
  const naArena = s.phase === 'stage';
  const arenaEmFoco = naArena ? s.stages[s.stageCursor] : null;
  const beysDaLuta = naArena ? s.slots.flatMap((v) => (s.trio ? v.trio : [v.bey])).map((b) => String(b ?? '').split('@')[0]).join() : '';
  useEffect(() => { if (beysDaLuta) aquecer(beysDaLuta.split(',').filter((b) => cards?.beys?.includes(b)).map((b) => `/3d/beys/${b}.glb`)); }, [beysDaLuta, cards]);
  useEffect(() => {
    if (!cenario3d(arenaEmFoco)) return undefined;
    const t = setTimeout(() => aquecer([`/3d/arenas/${arenaEmFoco}.glb`]), 350);
    return () => clearTimeout(t);
  }, [arenaEmFoco]);

  const irParaBatalha = useCallback(() => onBattle(battleQuery(s)), [onBattle, s]);

  if (s.phase === 'done' && s.mode === 'arcade') return <Transicao onDone={irParaBatalha} />;
  if (s.phase === 'done') {
    const personagens = s.slots.map((slot) => roster.find((c) => c.slug === slot.character));
    return <WalkIn personagens={personagens} romData={romData} ps1={ps1} arena={s.stage} onDone={irParaBatalha} />;
  }

  return (
    <section aria-label="Seleção de personagens" className="sel-palco relative grid h-dvh grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] overflow-hidden">
      <Emblema className="sel-emblema" />
      <Lado jogador={0} s={s} cards={cards} romData={romData} ps1={ps1} flash={flash[0]} />
      <div className="relative z-10 grid content-center gap-5 px-4">
        {s.phase === 'stage' ? null : <Chamada s={s} />}
        {s.phase === 'stage' ? (
          <StageSelect
            stages={s.stages}
            cursor={s.stageCursor}
            cards={cards?.arenas}
            onPick={(i) => aplicar(reduceSelect({ ...sRef.current, stageCursor: i }, 0, i === sRef.current.stageCursor ? 'confirm' : 'none'), 'right')}
          />
        ) : (
          <Grade s={s} ps1={ps1} cards={cards} onPick={(jogador, i) => {
            // Clique/toque no card: move o cursor de quem está escolhendo e confirma.
            const slot = activeSlot(s, jogador);
            if (slot === null || s.slots[slot].step !== 'character') return;
            const atual = sRef.current;
            const movido = { ...atual, slots: atual.slots.map((v, j) => (j === slot ? { ...v, cursor: i } : v)) };
            aplicar(reduceSelect(movido, jogador, 'confirm'), 'confirm');
          }} />
        )}
        <Dicas s={s} />
      </div>
      <Lado jogador={1} s={s} cards={cards} romData={romData} ps1={ps1} flash={flash[1]} />
      {banner ? <BannerDesafiante key={banner} /> : null}
      <div className="sel-divisa pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="sel-piso pointer-events-none absolute inset-x-0 bottom-0 h-40" aria-hidden="true" />
    </section>
  );
}

// Título da etapa: diz de quem é a vez, em cima da grade.
function Chamada({ s }) {
  const cpu = s.p2 === 'cpu';
  // Com dois jogadores escolhendo juntos, a grade é dos dois: o título só fala da bey quando todos estão nela.
  const naGrade = s.slots.some((slot, i) => (i === 0 || s.p2 !== 'none') && slot.step === 'character');
  const titulo = naGrade ? (cpu ? 'Escolha o adversário' : 'Escolha seu blader') : s.trio ? (cpu ? 'Três beys da CPU' : 'Suas três beys') : cpu ? 'Escolha a bey dele' : 'Escolha sua bey';
  return (
    <div aria-live="polite">
      <FaixaTitulo key={titulo} as="h1" sobre={naGrade ? 'Inscrição' : 'Oficina'} className="sel-pop titulo-centro">{titulo}</FaixaTitulo>
    </div>
  );
}

// Onde cada vaga está na grade: escolhendo (cursor que pulsa) ou travada no card de quem foi escolhido.
function marcasDoCard(s, i) {
  return s.slots
    .map((slot, vaga) => {
      const cpu = vaga === 1 && s.p2 === 'cpu';
      if (vaga === 1 && s.p2 === 'none') return null;
      const travado = slot.step !== 'character';
      const card = travado ? s.characters.indexOf(slot.character) : slot.cursor;
      return card === i ? { vaga, cpu, travado } : null;
    })
    .filter(Boolean);
}

function Grade({ s, ps1, cards, onPick }) {
  let inicio = 0;
  const linhas = s.rows.map((n) => {
    const linha = Array.from({ length: n }, (_, k) => inicio + k);
    inicio += n;
    return linha;
  });
  return (
    <div className="grid justify-center gap-3" role="listbox" aria-label="Personagens">
      {linhas.map((linha) => (
        <div key={linha[0]} className="flex justify-center gap-3" role="presentation">
          {linha.map((i) => (
            <Card key={i} i={i} s={s} ps1={ps1} cards={cards} onPick={onPick} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Card({ i, s, ps1, cards, onPick }) {
  const aleatorio = isRandomCard(s, i);
  const c = aleatorio ? null : roster[i];
  const marcas = marcasDoCard(s, i);
  const foco = marcas.some((m) => !m.travado);
  const temCard = c && cards?.bladers?.includes(c.slug);
  return (
    <button
      type="button"
      role="option"
      aria-selected={marcas.length > 0}
      aria-label={aleatorio ? 'Aleatório' : c.nome}
      onClick={() => onPick(s.p2 === 'human' && activeSlot(s, 0) === null ? 1 : 0, i)}
      className="sel-card relative grid aspect-[3/4] overflow-hidden text-left"
      data-foco={foco}
      data-travado={marcas.some((m) => m.travado)}
    >
      {aleatorio ? (
        <span className="cartela grid h-full place-items-center text-6xl text-chamada">?</span>
      ) : !cards ? (
        <span className="esqueleto block h-full w-full" />
      ) : temCard ? (
        <Arte src={cardBlader(c.slug)} alt="" className="sel-card-arte h-full w-full object-cover" />
      ) : (
        <img src={ps1?.personagens?.[c.slug] ? ps1Portrait(c.slug, 'normal', 'a') : retrato(c.slug)} alt="" className="h-full w-full object-cover object-top" />
      )}
      <span className="sel-card-nome absolute inset-x-0 bottom-0 px-2 pb-1 pt-7 text-base font-extrabold uppercase leading-tight">
        {aleatorio ? 'Aleatório' : c.nome}
      </span>
      {marcas.map((m) => (
        <span
          key={m.vaga}
          className={cn(
            'pointer-events-none absolute inset-0 border-[5px]',
            !m.travado && 'sel-cursor',
            m.cpu ? 'border-texto-3 text-texto-3' : m.vaga === 0 ? 'border-p1 text-p1' : 'border-p2 text-p2',
          )}
          // Os dois no mesmo card: a moldura se divide na diagonal, metade de cada cor.
          style={marcas.length > 1 ? { clipPath: m.vaga === 0 ? 'polygon(0 0,100% 0,0 100%)' : 'polygon(100% 0,100% 100%,0 100%)' } : undefined}
        />
      ))}
      {marcas.map((m) => (
        <span
          key={`rotulo-${m.vaga}`}
          className={cn(
            'pointer-events-none absolute top-0 px-2 py-0.5 text-sm font-extrabold text-tinta',
            m.vaga === 0 ? 'left-0' : 'right-0',
            m.cpu ? 'bg-texto-3' : m.vaga === 0 ? 'bg-p1' : 'bg-p2',
          )}
        >
          {m.cpu ? 'CPU' : `P${m.vaga + 1}`}
        </span>
      ))}
    </button>
  );
}

// Um lado da tela: personagem de corpo inteiro com luz de recorte; em cima dele, o carrossel quando escolhe a bey.
function Lado({ jogador, s, cards, romData, ps1, flash }) {
  const slot = s.slots[jogador];
  const direita = jogador === 1;
  const cpu = direita && s.p2 === 'cpu';
  const esperandoP2 = direita && s.p2 === 'none';
  const aviso = s.mode === 'versus' ? 'Aperte Options para entrar' : s.mode === 'arcade' ? 'Sete desafiantes te esperam' : 'Depois, escolha o adversário';
  const emFoco = esperandoP2
    ? null
    : slot.step === 'character' ? (isRandomCard(s, slot.cursor) ? null : roster[slot.cursor]) : roster.find((c) => c.slug === slot.character);
  const cor = cpu ? 'var(--texto-3)' : direita ? 'var(--p2)' : 'var(--p1)';

  return (
    <div key={`lado-${flash}`} className="relative grid grid-rows-[auto_1fr_auto] gap-2 px-6 pb-8 pt-6" data-trava={flash > 0}>
      {flash > 0 ? <span className="sel-flash pointer-events-none absolute inset-0 z-20" style={{ background: cor }} aria-hidden="true" /> : null}
      <span className={cn('z-10 w-fit px-2 py-0.5 text-lg font-extrabold text-tinta', direita && 'justify-self-end')} style={{ background: cor }}>
        {cpu ? 'CPU' : `P${jogador + 1}`}
        {slot.step === 'ready' ? ' · pronto' : ''}
      </span>

      <div className="relative min-h-0">
        {esperandoP2 ? (
          <div className="grid h-full place-items-center text-center">
            <p className="cartela animate-pulse text-3xl uppercase text-texto-2">{aviso}</p>
          </div>
        ) : emFoco ? (
          <>
            {slot.step !== 'character' && ps1?.feras?.[emFoco.fera] ? (
              // Fera bit surgindo atrás do personagem ao escolher (D-040); a arte do PS1 olha para a esquerda.
              <img
                key={`fera-${emFoco.slug}`}
                src={ps1Beast(emFoco.fera)}
                alt=""
                className={cn('sel-fera pointer-events-none absolute top-[34%] w-[135%] max-w-none', direita ? '-right-[20%]' : '-left-[20%] -scale-x-100')}
                aria-hidden="true"
              />
            ) : null}
            {/* Modelo 3D quando existe (D-059); senão o retrato do PS1 ou o próprio, como antes. */}
            <Personagem3D
              key={`3d-${emFoco.slug}`}
              slug={emFoco.slug}
              clipe={clipeDaEtapa(slot.step)}
              virada={viradaDoLado(jogador, 'selecao')}
              luz={cor}
              enquadramento={QUADRO}
              label={emFoco.nome}
              espera={<Girando className={cn('absolute bottom-2 z-10', direita ? 'right-0' : 'left-0')}>Chamando {emFoco.nome}</Girando>}
              // Corpo inteiro: quando o carrossel das beys aparece em cima, o personagem encolhe para baixo dele.
              className={cn(
                'sel-figura absolute bottom-0 max-h-[78vh] w-full max-w-[34rem] transition-[height] duration-300 ease-out motion-reduce:transition-none',
                slot.step === 'character' ? 'h-full' : 'h-[calc(100%-14rem)]',
                direita ? 'right-0' : 'left-0',
              )}
              style={{ '--entra-de': direita ? '40px' : '-40px' }}
              fallback={
                // Enquanto o 3D carrega, o card do blader; sem card, o retrato.
                cards?.bladers?.includes(emFoco.slug) ? (
                  <img src={cardBlader(emFoco.slug)} alt={emFoco.nome} className={cn('sel-card-espera absolute bottom-0 h-full max-h-[78vh] w-full object-contain object-bottom', direita && '-scale-x-100')} />
                ) : ps1?.personagens?.[emFoco.slug] ? (
                  <img
                    key={`${emFoco.slug}-${slot.step}`}
                    src={ps1Portrait(emFoco.slug, POSE[slot.step], direita ? 'b' : 'a')}
                    alt={emFoco.nome}
                    className={cn('sel-figura absolute bottom-0 h-auto max-h-[78vh] w-full max-w-[34rem] object-contain object-bottom', direita ? 'right-0' : 'left-0')}
                    data-entrando="true"
                    style={{ '--luz': cor, '--entra-de': direita ? '40px' : '-40px' }}
                  />
                ) : (
                  <img
                    key={emFoco.slug}
                    src={retrato(emFoco.slug)}
                    alt={emFoco.nome}
                    className={cn('sel-figura absolute bottom-0 h-full max-h-[78vh] w-auto object-contain', direita ? 'right-0 -scale-x-100' : 'left-0')}
                    data-entrando="true"
                    style={{ '--luz': cor, '--entra-de': direita ? '40px' : '-40px' }}
                  />
                )
              }
            />
          </>
        ) : (
          <div className="grid h-full place-items-center">
            <span className="cartela text-[10rem] leading-none text-chamada/70">?</span>
          </div>
        )}

        {slot.step === 'bey' || slot.step === 'ready' ? (
          <div className="absolute inset-x-0 top-0 z-10 grid justify-items-center rounded-sm bg-tinta/55 p-3">
            <BeyCarousel
              ids={slot.step === 'ready' ? (s.beys[slot.character] ?? []) : opcoesDeBey(s, jogador)}
              cursor={slot.step === 'ready' ? Math.max(0, (s.beys[slot.character] ?? []).indexOf(slot.bey)) : slot.beyCursor}
              dono={slot.character}
              trio={s.trio && slot.step === 'ready'}
              generated={generated}
              romData={romData}
              cards={cards?.beys}
              jogador={jogador}
              pronto={slot.step === 'ready'}
            />
            {s.trio ? <Trio ids={slot.trio} cards={cards?.beys} romData={romData} jogador={jogador} /> : null}
            {slot.randomPick ? <p className="mt-2 text-sm font-semibold text-chamada">Sorteado</p> : null}
          </div>
        ) : null}
      </div>

      {esperandoP2 ? null : (
        <FichaBlader
          blader={emFoco}
          bey={generated[slot.step === 'character' ? s.beys[emFoco?.slug]?.[0] : (slot.bey ?? opcoesDeBey(s, jogador)[slot.beyCursor])]}
          cor={cor}
          direita={direita}
        />
      )}
    </div>
  );
}

// As três da partida (D-163), na ordem em que foram escolhidas; as vagas vazias dizem quantas faltam.
function Trio({ ids, cards, romData, jogador }) {
  return (
    <div className="mt-2 flex gap-2" role="img" aria-label={`${ids.length} de ${NO_TRIO} beys escolhidas`}>
      {Array.from({ length: NO_TRIO }, (_, k) => (
        <span key={k} className={cn('grid h-11 w-11 place-items-center border-2 text-base font-extrabold', ids[k] ? (jogador ? 'border-p2' : 'border-p1') : 'border-texto-3 text-texto-3')}>
          {ids[k] ? <BeyTop id={ids[k]} generated={generated} romData={romData} cards={cards} size={38} girando={false} /> : k + 1}
        </span>
      ))}
    </div>
  );
}

// Faixa de "novo desafiante" quando o P2 aperta Options, atravessando a tela.
function BannerDesafiante() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/3 z-30 grid place-items-center" aria-live="assertive">
      <p className="sel-banner cartela w-full bg-chamada py-3 text-center text-5xl uppercase text-tinta">Novo desafiante!</p>
    </div>
  );
}

// Arcade: sem arena nem entrada aqui (cada luta tem a sua); só um respiro antes da escada.
function Transicao({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 400);
    return () => clearTimeout(t);
  }, [onDone]);
  return <section aria-label="Preparando o Arcade" className="sel-palco relative h-dvh"><TelaCarregando titulo="Montando o torneio" /></section>;
}

function Dicas({ s }) {
  const etapa = s.phase === 'stage' ? 'arena' : 'personagem';
  return (
    <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-texto-2">
      <ControlHint pad="cross" tecla="F / Enter">
        Confirmar
      </ControlHint>
      <ControlHint pad="circle" tecla="G / Backspace">
        Voltar
      </ControlHint>
      {etapa === 'personagem' && s.p2 !== 'human' && s.mode === 'versus' ? (
        <ControlHint pad="options" tecla="P">
          Entrar como P2
        </ControlHint>
      ) : null}
    </div>
  );
}
