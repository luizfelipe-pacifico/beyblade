// O poder de cada fera bit enquanto ela está em campo (D-148, docs/jogo/PODERES.md): o elemento dela no anime toma a
// arena. `elemento` escolhe o desenho (src/render/poderes-3d.js); os números ficam em src/sim/poderes.js.
export const PODERES = {
  dragoon: { nome: 'Furacões', elemento: 'vento', cor: '#7fe9ff', faz: 'Furacões varrem a arena, arrastam o oponente e o jogam longe' },
  dranzer: { nome: 'Rastro de fogo', elemento: 'fogo', cor: '#ff3b1a', faz: 'A bey solta fogo por onde passa. Quem encosta queima: perde giro e fôlego' },
  'black-dranzer': { nome: 'Chamas negras', elemento: 'fogo-negro', cor: '#9b3dff', faz: 'De perto, suga o giro. Cada choque rouba a barra da fera do oponente' },
  driger: { nome: 'Tigres de raio', elemento: 'raio', cor: '#7cff6b', faz: 'Cada choque chama um tigre elétrico que bate de novo logo depois' },
  draciel: { nome: "Moinho d'água", elemento: 'agua', cor: '#3f8bff', faz: 'Um redemoinho puxa o oponente para o centro, freia e enfraquece. O contra-ataque da Draciel dói mais' },
  'gaia-dragoon': { nome: 'Terra rachada', elemento: 'terra', cor: '#ffb02a', faz: 'O chão treme em ondas que desequilibram e empurram. Pule para escapar' },
  wolborg: { nome: 'Prato congelado', elemento: 'gelo', cor: '#9ff4ff', faz: 'A arena vira gelo: o oponente derrapa, demora a virar e perde giro' },
  falborg: { nome: 'Vento cortante', elemento: 'nevasca', cor: '#dff6ff', faz: 'Lâminas de vento gelado cruzam a arena e cortam de longe' },
  galeon: { nome: 'Relâmpago negro', elemento: 'raio-negro', cor: '#a066ff', faz: 'Uma casca elétrica: quem encosta é repelido e fica tonto' },
  griffolyon: { nome: 'Chuva de penas', elemento: 'laminas', cor: '#ff9df5', faz: 'Penas afiadas caem em volta do oponente. As marcas no chão avisam onde' },
  zeus: { nome: 'Rei das trevas', elemento: 'trevas', cor: '#4a3cff', faz: 'A arena escurece e um vórtice puxa o oponente, tira giro, fôlego e a barra da fera' },
};
