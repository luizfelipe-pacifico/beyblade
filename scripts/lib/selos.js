// Selos do personagem 3D (D-124): o que o usuário aprovou não se remodela. Cada selo trava a sua parte da ficha;
// com os três, o personagem está pronto e nem o gerador refaz o modelo.
export const SELOS = {
  corpo: ['altura', 'corpo', 'porte', 'estilo'],
  rosto: ['cranio', 'rosto', 'cabelo'],
  roupa: ['traje', 'roupa', 'cores'],
};

export const pronto = (ficha) => Object.keys(SELOS).every((s) => ficha?.selos?.[s]);

// Partes travadas que a mudança mexeria: [] quando pode gravar.
export function travadas(antes, depois) {
  const igual = (k) => JSON.stringify(antes?.[k]) === JSON.stringify(depois?.[k]);
  if (pronto(antes)) return Object.keys({ ...antes, ...depois }).filter((k) => k !== 'selos' && !igual(k));
  return Object.entries(SELOS).filter(([s]) => antes?.selos?.[s]).flatMap(([, chaves]) => chaves.filter((k) => !igual(k)));
}

export const erroDeSelo = (slug, chaves) => `${slug}: ${chaves.join(', ')} tem selo de pronto. Só o usuário tira um selo (D-124).`;
