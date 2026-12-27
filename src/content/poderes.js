// O poder de cada fera bit enquanto ela está em campo (D-148, docs/jogo/PODERES.md): o elemento dela no anime toma a
// arena. `elemento` escolhe o desenho (src/render/poderes-3d.js); os números ficam em src/sim/poderes.js.
export const PODERES = {
  dragoon: { nome: 'Furacões', elemento: 'vento', cor: '#2fb0ff', faz: 'Furacões varrem a arena, arrastam o oponente e o jogam longe' },
  dranzer: { nome: 'Rastro de fogo', elemento: 'fogo', cor: '#ff3b1a', faz: 'A bey solta fogo por onde passa. Quem encosta queima: perde giro e fôlego' },
  'black-dranzer': { nome: 'Chamas negras', elemento: 'fogo-negro', cor: '#9b3dff', faz: 'De perto, suga o giro. Cada choque rouba a barra da fera do oponente' },
  driger: { nome: 'Tigres de raio', elemento: 'raio', cor: '#7cff6b', faz: 'Cada choque chama um tigre elétrico que bate de novo logo depois' },
  draciel: { nome: "Moinho d'água", elemento: 'agua', cor: '#2f62ff', faz: 'Um redemoinho puxa o oponente para o centro, freia e enfraquece. O contra-ataque da Draciel dói mais' },
  'gaia-dragoon': { nome: 'Terra rachada', elemento: 'terra', cor: '#ffb02a', faz: 'O chão treme em ondas que desequilibram e empurram. Pule para escapar' },
  wolborg: { nome: 'Prato congelado', elemento: 'gelo', cor: '#9ff4ff', faz: 'A arena vira gelo: o oponente derrapa, demora a virar e perde giro' },
  falborg: { nome: 'Vento cortante', elemento: 'nevasca', cor: '#dff6ff', faz: 'Lâminas de vento gelado cruzam a arena e cortam de longe' },
  galeon: { nome: 'Relâmpago negro', elemento: 'raio-negro', cor: '#a066ff', faz: 'Uma casca elétrica: quem encosta é repelido e fica tonto' },
  griffolyon: { nome: 'Chuva de penas', elemento: 'laminas', cor: '#ff9df5', faz: 'Penas afiadas caem em volta do oponente. As marcas no chão avisam onde' },
  zeus: { nome: 'Rei das trevas', elemento: 'trevas', cor: '#4a3cff', faz: 'A arena escurece e um vórtice puxa o oponente, tira giro e fôlego' },
};

// Técnica do acelerador (D-156): com a fera em campo, segurar R2 e fazer o gesto dela. Regras em src/sim/tecnicas-fera.js.
export const TECNICA_DA_FERA = {
  dranzer: { nome: 'Voo de fogo', como: 'Parado, segure R2', faz: 'Um tornado de fogo levanta a bey. Mire com o direcional e solte R2 para cair em cima' },
  dragoon: { nome: 'Olho do furacão', como: 'Segure R2 e gire o direcional em círculos', faz: 'A bey vira um furacão, puxa o oponente, levanta e joga do alto' },
  'black-dranzer': { nome: 'Explosão negra', como: 'Parado, segure R2', faz: 'As chamas explodem perto dela e roubam giro e barra' },
  zeus: { nome: 'Eclipse', como: 'Parado, segure R2', faz: 'O vórtice cresce, prende o oponente e tira giro e fôlego' },
  draciel: { nome: 'Maré', como: 'Parado, segure R2', faz: 'O moinho transborda numa onda que joga todos para longe' },
  'gaia-dragoon': { nome: 'Queda de rocha', como: 'Pule com R2 segurado', faz: 'Cair no chão abre uma onda de pedra que lança para cima' },
  driger: { nome: 'Alcateia', como: 'Bata com R2 no máximo', faz: 'Três tigres de raio atacam em seguida' },
  galeon: { nome: 'Trovão negro', como: 'Bata com R2 no máximo', faz: 'A casca elétrica explode e arremessa' },
  wolborg: { nome: 'Congelar', como: 'Bata com R2 no máximo', faz: 'O oponente fica preso no gelo por um instante' },
  falborg: { nome: 'Corte ascendente', como: 'Bata com R2 no máximo', faz: 'O vento cortante levanta o oponente' },
  griffolyon: { nome: 'Garra do céu', como: 'Bata com R2 no máximo', faz: 'A fera agarra o oponente e o joga para o alto' },
};

// Como soltar, com a tecla de quem joga no lugar do R2.
export const comoSoltar = (fera, tecla = 'R2') => (TECNICA_DA_FERA[fera] ? { nome: TECNICA_DA_FERA[fera].nome, como: TECNICA_DA_FERA[fera].como.replace('R2', tecla) } : null);

// A Dragoon tem mais duas (D-168, D-174).
export const FURACOES_DA_DRAGOON = {
  gigante: { nome: 'Furacão gigante', como: 'Perto do centro, solte o direcional e segure R2', faz: 'Um furacão cresce e toma a arena enquanto você segurar. Protege dos golpes, mas gasta giro e fôlego' },
  invertido: { nome: 'Furacão invertido', como: 'Corra com R2 e pule na mureta', faz: 'Sobe ao céu de ponta-cabeça e puxa tudo. Quem é levado cai tonto: aperte ataque e mergulhe nele' },
};
