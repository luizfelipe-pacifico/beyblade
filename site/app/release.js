import { DOWNLOAD_URL, INSTALLER, RELEASES_URL, REPO } from './site';

// O site é estático: a pergunta ao GitHub é feita só no build, nunca no navegador de quem visita (/privacidade/).
// Publicou uma versão? Refaça o deploy (ou o próximo push na main) e o botão passa a baixar o instalador.
const dados = fetch(`${REPO.replace('github.com', 'api.github.com/repos')}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) })
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null)
  .then((r) => {
    const arquivo = r?.assets?.find((a) => a.name === INSTALLER);
    return arquivo ? { versao: r.tag_name, mb: Math.round(arquivo.size / 1048576) } : null;
  });

// Sem instalador publicado, o botão leva à página de versões em vez de a um erro 404.
export async function download() {
  const versao = await dados;
  return versao
    ? { pronto: true, href: DOWNLOAD_URL, rotulo: 'Baixar para Windows', nota: `Versão ${versao.versao.replace(/^v/, '')}, ${versao.mb} MB, para Windows 10 e 11 de 64 bits.` }
    : { pronto: false, href: RELEASES_URL, rotulo: 'Acompanhar o lançamento', nota: 'O instalador para Windows 10 e 11 está em testes e sai na página de versões do GitHub.' };
}
