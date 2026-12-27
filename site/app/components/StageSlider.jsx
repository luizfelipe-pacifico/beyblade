'use client';

import { useRef, useState } from 'react';
// Capturas do jogo instalado, sem material do anime: retratos, beys e arenas são do projeto.
const STAGES = [
  {
    name: 'Personagem',
    clause: 'Primeiro, escolha seu blader',
    text: 'Dez bladers, todos liberados desde o começo. Cada jogador escolhe o seu, no controle ou no teclado.',
    image: 'personagem',
    alt: 'Tela de escolha com os retratos dos dez bladers e a ficha do Tyson',
  },
  {
    name: 'Beyblade',
    clause: 'Depois, a beyblade',
    text: 'São 46, das três temporadas. Peso, ponta e lado do giro mudam a luta, e algumas trocam de ponta.',
    image: 'beyblade',
    alt: 'Tela de escolha da bey, com a Dragoon G do Tyson selecionada',
  },
  {
    name: 'Lançamento',
    clause: 'Então, lance',
    text: 'Reto, a bey corre em círculos por fora. Inclinado, ela mergulha pelo centro. Depois é 3, 2, 1, Go Shoot!',
    image: 'lancamento',
    alt: 'Duas beys logo depois do lançamento, no estádio vermelho da Arena Champions',
  },
  {
    name: 'Batalha',
    clause: 'Por fim, vença na arena',
    text: 'Ataque, defesa e esquiva se vencem em volta, e a fera bit muda a arena. Ganha quem derrubar o outro ou durar mais girando.',
    image: 'batalha',
    alt: 'Dragoon G e Dranzer G se chocam ao lado da zona de choque, com faíscas',
  },
];

export default function StageSlider() {
  const [step, setStep] = useState(0);
  const tabs = useRef([]);
  const stage = STAGES[step];

  function onKeyDown(event) {
    const next = {
      ArrowRight: (step + 1) % STAGES.length,
      ArrowLeft: (step - 1 + STAGES.length) % STAGES.length,
      Home: 0,
      End: STAGES.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setStep(next);
    tabs.current[next].focus();
  }

  return (
    <section id="como-jogar" className="stages" aria-labelledby="como-jogar-titulo">
      <div className="section-intro" data-reveal="">
        <h2 id="como-jogar-titulo" className="head">Do lançamento à arena</h2>
        <p className="lead">Quatro passos entre abrir o jogo e a primeira pancada.</p>
      </div>
      <div className="stage-names" role="tablist" aria-label="Etapas da partida" onKeyDown={onKeyDown}>
        {STAGES.map((s, i) => (
          <button key={s.name} type="button" role="tab" id={`step-${i}`} aria-controls="stage-preview"
            aria-selected={i === step} tabIndex={i === step ? 0 : -1}
            ref={(el) => { tabs.current[i] = el; }} onClick={() => setStep(i)}>
            <span className="step-number" aria-hidden="true">{i + 1}</span>{s.name}
          </button>
        ))}
      </div>
      <div className="stages-panel" id="stage-preview" role="tabpanel" tabIndex={0} aria-labelledby={`step-${step}`}>
        <div className="stages-copy">
          <h3>{stage.clause}</h3>
          <p className="lead">{stage.text}</p>
        </div>
        <div className="stages-ui">
          <img className="stages-shot" src={`/images/jogo/${stage.image}-1280.webp`} srcSet={`/images/jogo/${stage.image}-640.webp 640w, /images/jogo/${stage.image}-1280.webp 1280w`}
            sizes="(max-width: 800px) 92vw, 55vw" width="1280" height="720" alt={stage.alt} loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  );
}
