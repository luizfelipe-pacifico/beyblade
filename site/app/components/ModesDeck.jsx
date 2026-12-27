import { ArrowUpRight } from 'lucide-react';
import { ROADMAP_URL } from '../site';
import BeyArtwork from './BeyArtwork';

const MODES = [
  ['1 contra 1', 'Dois jogadores no mesmo PC: dois DualShock 4, os dois no teclado ou um de cada.'],
  ['Contra a CPU', 'Cinco níveis, do que erra bastante ao que aprende os seus hábitos e responde.'],
  ['Arcade', 'Sete lutas seguidas, cada vez mais difíceis, até o chefe final.'],
  ['Aprender a jogar', 'Seis lições curtas, uma jogada por vez, contra uma rival que espera você acertar.'],
  ['Treino', 'Um boneco que faz o que você mandar, com a medida de cada golpe.'],
];

export default function ModesDeck() {
  return (
    <section id="modos" className="modes" aria-labelledby="modos-titulo">
      <div className="section-intro" data-reveal="">
        <h2 id="modos-titulo" className="head">Encontre sua luta</h2>
        <p className="lead">Cinco modos, todos para jogar sem internet.</p>
      </div>
      <article className="mode-feature" data-reveal="">
        <div><h3>{MODES[0][0]}</h3><p>{MODES[0][1]}</p></div>
        <div className="versus-art" role="img" aria-label="Dragoon e Dranzer frente a frente">
          <BeyArtwork model="dragoon-s" alt="" sizes="(max-width: 800px) 38vw, 24vw" />
          <span aria-hidden="true">VS</span>
          <BeyArtwork model="dranzer-s" alt="" sizes="(max-width: 800px) 38vw, 24vw" />
        </div>
      </article>
      <div className="mode-list">
        {MODES.slice(1).map(([title, text]) => (
          <article className="mode" key={title} data-reveal="">
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <a className="text-link" href={ROADMAP_URL}>Ver o que vem depois <ArrowUpRight size={18} aria-hidden="true" /></a>
    </section>
  );
}
