import { ArrowUpRight, Download, Gamepad2, Keyboard, WifiOff } from 'lucide-react';
import CharacterSelect from './components/CharacterSelect';
import Footer from './components/Footer';
import ModesDeck from './components/ModesDeck';
import ControlGuide from './components/ControlGuide';
import SiteNav from './components/SiteNav';
import Reveal from './components/Reveal';
import StageSlider from './components/StageSlider';
import HeroBey from './components/HeroBey';
import BattleLoop from './components/BattleLoop';
import { download } from './release';
import { INSTALLER, ISSUES_URL, MILESTONES, RELEASES_URL, ROADMAP_URL } from './site';

function Hero({ baixar }) {
  return (
    <header className="hero" id="topo">
      <SiteNav baixar={baixar} />
      <div className="hero-body">
        <div className="hero-intro">
          <h1 className="hero-title">
            <span className="line">
              <span data-line="" style={{ '--i': 0 }}>
                Beyblade
              </span>
            </span>
            <span className="line">
              <span data-line="" style={{ '--i': 1 }}>
                Arena
              </span>
            </span>
          </h1>
          <div className="hero-copy">
            <p className="lead" style={{ '--i': 0 }}>
              A batalha do anime no seu PC: escolha o blader, lance a beyblade e lute contra um amigo ou a CPU, no
              controle de PS4 ou no teclado.
            </p>
            <div style={{ '--i': 1 }}>
              <a className="button" href={baixar.href}>
                <Download size={20} strokeWidth={2.5} aria-hidden="true" />
                {baixar.rotulo}
              </a>
            </div>
            <p className="hero-meta">Grátis e sem conta. {baixar.nota}</p>
            <div className="hero-features">
              <span><Gamepad2 size={21} aria-hidden="true" /> Dois jogadores</span>
              <span><Keyboard size={21} aria-hidden="true" /> Controle ou teclado</span>
              <span><WifiOff size={21} aria-hidden="true" /> Offline</span>
            </div>
          </div>
        </div>
        <HeroBey />
      </div>
    </header>
  );
}

function Controls() {
  return (
    <section id="controles" className="controls" aria-labelledby="controles-titulo">
      <div className="section-intro" data-reveal="">
        <h2 id="controles-titulo">Dois no mesmo PC</h2>
        <p className="lead">Controle ou teclado, vocês escolhem. Quem está começando pode segurar um botão e deixar a bey perseguir a rival.</p>
      </div>
      <div className="controls-layout">
        <div className="controls-visual">
          <BattleLoop />
          <p className="lead">A disputa fica entre vocês.</p>
          <p>Sem conta, sem internet. As partidas ficam salvas no próprio PC.</p>
        </div>
        <ControlGuide />
      </div>
    </section>
  );
}

function Status() {
  const current = MILESTONES.find((m) => m.atual);
  return (
    <section id="estagio" className="status" aria-labelledby="estagio-titulo">
      <div className="status-board">
        <div className="status-intro" data-reveal="">
          <h2 id="estagio-titulo">Em que pé está</h2>
          <p className="lead">As lutas, os modos e as arenas em 3D já funcionam. Agora é acertar equilíbrio e desempenho, com gente de verdade jogando.</p>
          <a className="text-link" href={ROADMAP_URL}>Acompanhar no GitHub <ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
        <div className="roadmap">
          <div className="milestone-current">
            <h3>{current.name}</h3>
            <p className="state">{current.status}</p>
            <p>{current.note}.</p>
          </div>
          <details className="roadmap-next">
            <summary>Ver todas as etapas</summary>
            <ol>
              {MILESTONES.filter((m) => !m.atual).map((m) => (
                <li className="milestone" key={m.name}>
                  <div><strong>{m.name}</strong><p>{m.note}</p></div>
                  <span className="small">{m.status}</span>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>
    </section>
  );
}

function DownloadBand({ baixar }) {
  return (
    <section className="download" id="baixar" aria-labelledby="download-titulo">
      <div>
        <h2 id="download-titulo">A próxima disputa é no PC</h2>
        <p className="lead">Beyblade Arena é gratuito. Instala sem pedir senha de administrador e joga sem internet.</p>
      </div>
      <div className="download-actions">
        <a className="button" href={baixar.href}><Download size={22} aria-hidden="true" />{baixar.rotulo}</a>
        <p className="small">{baixar.nota}</p>
        <a className="text-link" href={RELEASES_URL}>Ver versões no GitHub <ArrowUpRight size={18} aria-hidden="true" /></a>
      </div>
    </section>
  );
}

const faq = (baixar) => [
  {
    q: 'Já dá para jogar?',
    a: baixar.pronto ? (
      <p>Sim. Baixe o instalador, abra e escolha <strong>Aprender a jogar</strong> no menu: são seis lições curtas. O jogo ainda recebe ajustes, então vale voltar à <a href={RELEASES_URL}>página de versões</a> de vez em quando.</p>
    ) : (
      <p>O jogo já funciona do lançamento ao resultado, mas o instalador ainda não foi publicado. Quando sair, estará na <a href={RELEASES_URL}>página de versões</a> do GitHub.</p>
    ),
  },
  {
    q: 'Nunca joguei. É difícil?',
    a: (
      <p>
        Comece por <strong>Aprender a jogar</strong>, que ensina uma jogada por vez e não tem derrota. Nas configurações
        dá para escolher o ritmo da luta (calmo, normal ou rápido) e deixar ligada a ajuda de controle: segurando o
        ataque, a bey persegue a rival e investe sozinha.
      </p>
    ),
  },
  {
    q: 'Por que o Windows mostra um aviso?',
    a: (
      <>
        <p>
          O aviso do SmartScreen aparece porque o instalador não tem assinatura digital, que é paga e cara para um
          projeto de fã. Ele não quer dizer que o arquivo tem vírus. Para instalar:
        </p>
        <ol>
          <li>Clique em <strong>Mais informações</strong>.</li>
          <li>Clique em <strong>Executar assim mesmo</strong>.</li>
        </ol>
        <p>
          Para conferir que o arquivo é o original, compare o SHA-256 com o publicado na página da versão. No
          PowerShell:
        </p>
        <pre>
          <code>Get-FileHash .\{INSTALLER} -Algorithm SHA256</code>
        </pre>
      </>
    ),
  },
  {
    q: 'Preciso de um controle de PS4?',
    a: (
      <p>
        Não. Tudo funciona no teclado, inclusive os menus, e dois jogadores podem dividir o mesmo teclado: um anda com{' '}
        <span className="key">W</span> <span className="key">A</span> <span className="key">S</span>{' '}
        <span className="key">D</span>, o outro as setas. O DualShock 4 é o controle de referência, por USB ou
        Bluetooth.
      </p>
    ),
  },
  {
    q: 'Meu controle não responde. O que pode ser?',
    a: (
      <p>
        Se a Steam estiver aberta, ela pode capturar o DualShock 4 e mudar o que o jogo recebe. Feche a Steam e
        reconecte o controle. Se continuar, <a href={ISSUES_URL}>abra uma issue</a> dizendo o controle e como ele
        está conectado.
      </p>
    ),
  },
  {
    q: 'Quanto custa? Tem anúncio?',
    a: <p>Nada. O jogo é gratuito, sem anúncios, sem compras dentro dele e sem conta. É um projeto de fã.</p>,
  },
  {
    q: 'Roda no meu computador?',
    a: (
      <>
        <p>
          Precisa de Windows 10 ou 11 de 64 bits. A meta é rodar a 60 quadros por segundo em 1080p com
          o vídeo integrado de um notebook comum. Se o 3D não abrir no seu computador, a luta continua em um desenho 2D.
        </p>
        <p>Por enquanto não há versão para Mac, Linux ou celular.</p>
      </>
    ),
  },
  {
    q: 'É um jogo oficial de Beyblade?',
    a: (
      <p>
        Não. É um projeto de fã, gratuito e sem fins lucrativos, sem vínculo com a Takara Tomy, Hasbro, Nelvana ou
        d-rights. Beyblade, os personagens e as feras bit pertencem aos seus donos. Se você representa algum deles e
        quer que algo seja retirado, <a href={ISSUES_URL}>abra uma issue</a> e o conteúdo sai do ar.
      </p>
    ),
  },
];

function Faq({ baixar }) {
  return (
    <section id="perguntas" aria-labelledby="perguntas-titulo">
      <div className="faq-head">
        <h2 id="perguntas-titulo">Perguntas</h2>
      </div>
      {faq(baixar).map(({ q, a }) => (
        <details name="questions" className="qa" key={q}>
          <summary>{q}</summary>
          <div className="qa-answer">
            {a}
          </div>
        </details>
      ))}
    </section>
  );
}

export default async function Home() {
  const baixar = await download();
  return (
    <>
      <a className="skip" href="#personagens">
        Pular para o conteúdo
      </a>
      <Hero baixar={baixar} />
      <main>
        <CharacterSelect />
        <StageSlider />
        <Controls />
        <ModesDeck />
        <Status />
        <DownloadBand baixar={baixar} />
        <Faq baixar={baixar} />
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
