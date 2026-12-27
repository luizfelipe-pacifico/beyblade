import './moldura.css';

// Fala do comentarista (D-248): uma linha acima dos comandos, só texto (o som da luta é outro assunto, D-241).
export function Comentario({ children }) {
  return (
    <p className="comentario" aria-live="off">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 0 0 7 0v-6A3.5 3.5 0 0 0 12 2zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V20h3v2H8v-2h3v-2.1A7 7 0 0 1 5 11z" /></svg>
      {children}
    </p>
  );
}
