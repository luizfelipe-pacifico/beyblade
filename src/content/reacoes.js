// O encontro dos poderes (D-157, docs/jogo/REACOES.md): com as duas feras em campo, o que cada par de elementos forma.
// `forma` escolhe a regra (src/sim/reacoes.js) e o desenho (src/render/reacoes-3d.js). A chave são os dois elementos em
// ordem alfabética.
const FORMAS = ['nevoa-glacial', 'vapor', 'tromba', 'tufao-de-fogo', 'nevasca-total', 'tempestade', 'areia', 'agua-eletrica', 'lama', 'lava', 'explosao', 'escuridao'];
export { FORMAS };
export const REACOES = {
  // fogo
  'fogo+gelo': { nome: 'Explosão glacial', forma: 'nevoa-glacial', faz: 'O fogo estoura o gelo: tudo voa e a arena se enche de névoa fria' },
  'agua+fogo': { nome: 'Vapor', forma: 'vapor', faz: 'A água apaga o fogo, e a nuvem quente toma o prato' },
  'fogo+vento': { nome: 'Tufão de fogo', forma: 'tufao-de-fogo', faz: 'O furacão engole as chamas e passa a queimar quem ele pega' },
  'fogo+nevasca': { nome: 'Névoa glacial', forma: 'nevoa-glacial', faz: 'O vento gelado bate no fogo e vira névoa' },
  'fogo+raio': { nome: 'Plasma', forma: 'explosao', faz: 'O raio acende as chamas de uma vez' },
  'fogo+raio-negro': { nome: 'Plasma negro', forma: 'explosao', faz: 'A casca elétrica acende as chamas e estoura' },
  'fogo+terra': { nome: 'Lava', forma: 'lava', faz: 'As rachaduras se enchem de fogo: poças que queimam quem pisa' },
  'fogo+laminas': { nome: 'Penas em chamas', forma: 'lava', faz: 'As penas caem acesas e deixam o chão queimando' },
  'fogo+trevas': { nome: 'Sol engolido', forma: 'escuridao', faz: 'O vórtice engole a luz do fogo e a arena apaga' },
  'fogo+fogo-negro': { nome: 'Fênix contra fênix', forma: 'explosao', faz: 'As duas chamas disputam o mesmo ar e explodem' },
  // fogo negro
  'fogo-negro+gelo': { nome: 'Gelo queimado', forma: 'nevoa-glacial', faz: 'O gelo racha com a chama negra e solta névoa' },
  'agua+fogo-negro': { nome: 'Vapor escuro', forma: 'vapor', faz: 'A água abafa a chama negra e a fumaça sobe' },
  'fogo-negro+vento': { nome: 'Tufão negro', forma: 'tufao-de-fogo', faz: 'O furacão carrega a chama negra' },
  'fogo-negro+nevasca': { nome: 'Fumaça fria', forma: 'vapor', faz: 'O vento gelado abafa a chama' },
  'fogo-negro+raio': { nome: 'Descarga negra', forma: 'explosao', faz: 'O raio estoura a aura negra' },
  'fogo-negro+raio-negro': { nome: 'Colapso negro', forma: 'escuridao', faz: 'As duas auras negras se somam e escurecem tudo' },
  'fogo-negro+terra': { nome: 'Lava negra', forma: 'lava', faz: 'A chama desce pelas rachaduras' },
  'fogo-negro+laminas': { nome: 'Cinzas', forma: 'escuridao', faz: 'As penas queimam no ar e viram cinza escura' },
  'fogo-negro+trevas': { nome: 'Noite sem fim', forma: 'escuridao', faz: 'Chama negra e trevas: ninguém enxerga direito' },
  // água
  'agua+vento': { nome: "Tromba d'água", forma: 'tromba', faz: 'O tornado suga a água e vira um furacão que arrasta e joga longe' },
  'agua+raio': { nome: 'Água eletrificada', forma: 'agua-eletrica', faz: 'O raio corre pela água: quem está nela leva choque' },
  'agua+raio-negro': { nome: 'Maré elétrica', forma: 'agua-eletrica', faz: 'A casca elétrica descarrega na água' },
  'agua+gelo': { nome: 'Lago congelado', forma: 'nevasca-total', faz: 'O moinho congela girando: o prato inteiro escorrega' },
  'agua+nevasca': { nome: 'Granizo', forma: 'nevasca-total', faz: 'As gotas congelam no vento' },
  'agua+terra': { nome: 'Lama', forma: 'lama', faz: 'A água entra nas rachaduras: o meio vira lama e prende as beys' },
  'agua+laminas': { nome: 'Chuva cortante', forma: 'tromba', faz: 'O vento das asas levanta a água numa tromba' },
  'agua+trevas': { nome: 'Abismo', forma: 'tromba', faz: 'O vórtice escuro e o moinho viram um redemoinho só' },
  // gelo e nevasca
  'gelo+vento': { nome: 'Nevasca total', forma: 'nevasca-total', faz: 'O furacão levanta o gelo: escorrega, esfria e desvia' },
  'nevasca+vento': { nome: 'Frente fria', forma: 'nevasca-total', faz: 'Os dois ventos se juntam numa nevasca' },
  'gelo+nevasca': { nome: 'Era do gelo', forma: 'nevasca-total', faz: 'Lobo e falcão congelam a arena inteira' },
  'gelo+raio': { nome: 'Gelo estilhaçado', forma: 'explosao', faz: 'O raio quebra a placa de gelo em estilhaços' },
  'gelo+raio-negro': { nome: 'Gelo trincado', forma: 'explosao', faz: 'A descarga estoura o gelo sob as beys' },
  'gelo+terra': { nome: 'Avalanche', forma: 'nevoa-glacial', faz: 'O tremor solta o gelo, que desaba em névoa' },
  'gelo+laminas': { nome: 'Chuva de estilhaços', forma: 'explosao', faz: 'As penas quebram a placa de gelo' },
  'gelo+trevas': { nome: 'Inverno escuro', forma: 'nevoa-glacial', faz: 'A névoa fria sobe do gelo no escuro' },
  'nevasca+raio': { nome: 'Tempestade de neve', forma: 'tempestade', faz: 'Raios caem no meio da nevasca' },
  'nevasca+raio-negro': { nome: 'Tempestade negra', forma: 'tempestade', faz: 'Raios escuros caem com o vento' },
  'nevasca+terra': { nome: 'Vento de poeira', forma: 'areia', faz: 'O vento levanta a terra solta' },
  'laminas+nevasca': { nome: 'Duelo de asas', forma: 'areia', faz: 'As duas rajadas giram uma na outra' },
  'nevasca+trevas': { nome: 'Noite polar', forma: 'nevasca-total', faz: 'Frio e escuro ao mesmo tempo' },
  // vento
  'raio+vento': { nome: 'Tempestade elétrica', forma: 'tempestade', faz: 'O furacão vira nuvem de tempestade: os raios marcam o chão antes de cair' },
  'raio-negro+vento': { nome: 'Céu negro', forma: 'tempestade', faz: 'O furacão chama os raios negros' },
  'terra+vento': { nome: 'Tempestade de areia', forma: 'areia', faz: 'O tornado levanta a terra: tira fôlego e desvia' },
  'laminas+vento': { nome: 'Furacão de penas', forma: 'areia', faz: 'O tornado carrega as penas afiadas' },
  'trevas+vento': { nome: 'Olho escuro', forma: 'tromba', faz: 'O vórtice e o furacão se fundem num só' },
  // raio, terra, lâminas, trevas
  'raio+raio-negro': { nome: 'Curto-circuito', forma: 'tempestade', faz: 'Os dois raios se perseguem pela arena' },
  'raio+terra': { nome: 'Pedra rachada', forma: 'explosao', faz: 'O raio desce e a terra o devolve em pedras' },
  'laminas+raio': { nome: 'Penas elétricas', forma: 'tempestade', faz: 'As penas caem carregadas' },
  'raio+trevas': { nome: 'Relâmpago no escuro', forma: 'tempestade', faz: 'Raios cortam a escuridão' },
  'raio-negro+terra': { nome: 'Terremoto elétrico', forma: 'explosao', faz: 'A descarga entra nas rachaduras' },
  'laminas+raio-negro': { nome: 'Penas negras', forma: 'tempestade', faz: 'A casca elétrica devolve as penas como raios' },
  'raio-negro+trevas': { nome: 'Buraco negro', forma: 'escuridao', faz: 'A luz some da arena' },
  'laminas+terra': { nome: 'Chuva de pedras', forma: 'areia', faz: 'O bater das asas levanta pedra e pó' },
  'terra+trevas': { nome: 'Fenda', forma: 'lama', faz: 'O chão afunda no escuro e segura as beys' },
  'laminas+trevas': { nome: 'Penas no escuro', forma: 'escuridao', faz: 'As penas caem sem ninguém ver' },
};
const IGUAIS = { nome: 'Ressonância', forma: 'explosao', faz: 'Dois poderes iguais se empurram e estouram' };
export const reacaoDe = (a, b) => (a === b ? IGUAIS : REACOES[[a, b].sort().join('+')] ?? null);
