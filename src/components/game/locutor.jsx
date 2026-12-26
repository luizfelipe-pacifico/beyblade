import './moldura.css';

// Caixa do locutor (D-146): nos jogos de Bakuten alguém narra toda tela, numa faixa embaixo. Aqui é o microfone.
export function Locutor({ children }) {
  return (
    <div className="locutor">
      <span className="locutor-bola" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 0 0 7 0v-6A3.5 3.5 0 0 0 12 2zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V20h3v2H8v-2h3v-2.1A7 7 0 0 1 5 11z" /></svg>
      </span>
      <p aria-live="polite">{children}</p>
    </div>
  );
}
