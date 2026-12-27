'use client';

import { useEffect, useState } from 'react';
import { mudarAjustes, PADRAO, RITMOS } from '@/game/ajustes';
import { useAjustes } from '@/hooks/use-ajustes';
import { APARELHOS, gravarAparelhos, lerAparelhos } from '@/input/devices';
import { MenuLista } from './menu-lista';

const girar = (lista, atual, passo) => lista[(lista.indexOf(atual) + passo + lista.length) % lista.length];

// Configurações (D-144): áudio, vídeo, controles e jogo numa lista só. Cada mudança vale na hora.
export function Configuracoes({ onVoltar, onStart, onAparelhos }) {
  const a = useAjustes();
  const [aparelhos, setAparelhos] = useState(['auto', 'auto']);
  useEffect(() => setAparelhos(lerAparelhos()), []);
  const volume = (id, rotulo, dica) => ({ id, grupo: 'Áudio', rotulo, dica, valor: String(a[id]), nivel: a[id], onLado: (p) => mudarAjustes({ [id]: Math.max(0, Math.min(10, a[id] + p)) }) });
  const chave = (id, grupo, rotulo, dica) => ({ id, grupo, rotulo, dica, valor: a[id] ? 'Sim' : 'Não', onLado: () => mudarAjustes({ [id]: !a[id] }) });
  const aparelho = (i) => ({
    id: `p${i}`, grupo: 'Controles', rotulo: `Jogador ${i + 1} joga com`, dica: APARELHOS[aparelhos[i]].dica, valor: APARELHOS[aparelhos[i]].nome,
    onLado: (p) => {
      const novo = aparelhos.map((v, k) => (k === i ? girar(Object.keys(APARELHOS), v, p) : v));
      gravarAparelhos(novo);
      setAparelhos(novo);
      onAparelhos?.(novo);
    },
  });
  const itens = [
    volume('musica', 'Música', 'Volume da trilha de fundo'),
    volume('efeitos', 'Efeitos e vozes', 'Volume dos choques, do lançamento, das feras e dos menus'),
    chave('cinema', 'Vídeo', 'Câmera de cinema', 'Aproxima e gira a câmera na fera, no crítico e na vitória'),
    chave('tremor', 'Vídeo', 'Tremor da câmera', 'Desligue se o balanço incomodar'),
    aparelho(0),
    aparelho(1),
    chave('vibracao', 'Controles', 'Vibração', 'O DualShock 4 vibra nos choques e nos golpes'),
    { id: 'ritmo', grupo: 'Jogo', rotulo: 'Ritmo da luta', dica: 'Calmo dá mais tempo para ler o outro; Rápido é para quem já domina', valor: { calmo: 'Calmo', normal: 'Normal', rapido: 'Rápido' }[a.ritmo], onLado: (p) => mudarAjustes({ ritmo: girar(Object.keys(RITMOS), a.ritmo, p) }) },
    chave('ajuda', 'Jogo', 'Ajuda no controle', 'Segurar o ataque persegue e investe sozinho, e a bey freia quando você muda de lado'),
    chave('dicas', 'Jogo', 'Comandos na tela', 'Mostra os botões principais embaixo, durante a luta'),
    { id: 'padrao', grupo: 'Jogo', rotulo: 'Restaurar o padrão', dica: 'Volta volume, vídeo, vibração e comandos na tela. Não mexe nos aparelhos', onEscolher: () => mudarAjustes(PADRAO) },
    { id: 'voltar', grupo: 'Jogo', rotulo: 'Voltar', onEscolher: onVoltar },
  ];
  return <MenuLista rotulo="Configurações" itens={itens} onVoltar={onVoltar} onStart={onStart} />;
}
