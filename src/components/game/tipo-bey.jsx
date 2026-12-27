// Ícone do tipo da bey e do lado para onde ela gira (D-189, D-190). Desenho nosso: lâminas para ataque, escudo para defesa,
// anel com relógio para resistência e balança para equilíbrio.
export const NOME_DO_TIPO = { attack: 'Ataque', defense: 'Defesa', stamina: 'Resistência', balance: 'Equilíbrio' };

const DESENHO = {
  attack: <path fill="currentColor" d="M12 1.5 14.4 9 22 6.8 16.4 12 22 17.2 14.4 15 12 22.5 9.6 15 2 17.2 7.6 12 2 6.8 9.6 9Z" />,
  defense: <path fill="currentColor" d="M12 1.8 21 5v6.6c0 5.2-3.7 8.9-9 10.9-5.3-2-9-5.7-9-10.9V5Zm0 4L7 7.6v4.2c0 3 1.9 5.2 5 6.6Z" />,
  stamina: <><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" strokeWidth="3.2" /><path d="M12 6.8V12l3.6 2.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>,
  balance: <path d="M12 3v17M6.5 20.5h11M4 6.5h16M1.8 14 4.8 7l3 7a3.2 3.2 0 0 1-6 0Zm14.4 0 3-7 3 7a3.2 3.2 0 0 1-6 0Z" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" />,
};

export const IconeTipo = ({ tipo, size = 18 }) => (
  <svg className="icone-tipo" data-tipo={tipo} viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={NOME_DO_TIPO[tipo] ?? NOME_DO_TIPO.balance}>{DESENHO[tipo] ?? DESENHO.balance}</svg>
);

export const IconeGiro = ({ dir, size = 18 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} role="img" aria-label={`Gira para a ${dir > 0 ? 'direita' : 'esquerda'}`} style={{ transform: dir > 0 ? undefined : 'scaleX(-1)' }}>
    <path d="M16 10a6 6 0 1 1-2.2-4.6M14.5 1.8v4.4h-4.4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
