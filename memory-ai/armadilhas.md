# Armadilhas que já custaram rodadas

| Sintoma | Causa | Saída |
| --- | --- | --- |
| Perna "quebrada", joelho para o lado | Giro livre entre poses | Resolver como dobradiça e testar todos os quadros |
| Peito e músculos marcados na roupa | Corpo atlético do MPFB e roupa que segue a pele | `muscle` até 0,2 e folga da roupa |
| Peito de mulher no 3/4, em todos | Abaixo da placa do peito a frente recuava 22 a 46 mm até a cintura | A frente cai quase a prumo (`RECUO` em `caimento.py`), também na jaqueta aberta, e só fecha nos últimos 10 cm |
| Cabelo em cogumelo ou coroa de espinhos | Franja e contorno com raízes separadas | Todas as mechas nascem do redemoinho (raiz em 80° a 98°), franja larga com o 7º valor em 0,68 |
| Cabeça quadrada de perfil | Nuca descendo até a linha do maxilar | Crânio acaba no lóbulo |
| Nariz some de frente | Luz suave apaga o relevo | Plano de sombra ao lado do dorso |
| Dedos dentro do cabo | Punho fechado genérico | `pegada` |
| Lançador e bey "arredondados" | Alisamento de normais igual ao da pele | `quinas` |
| Bey fora da mão em um clipe | Osso sem quadro-chave guarda a pose do clipe anterior | Limpar a pose entre clipes |
| Coxa atravessa a barra | Mola não sabe da perna | `_na_coxa` |
| Cabelo parece amassado, com gomos redondos | A mecha aponta para a câmera (de lado, vista de perfil), ou torce no caminho | Varra as pontas laterais para trás (`frente` negativo), mechas mais finas e 7º valor em 0,3; `mecha_curva` já não torce |
| Joelho entra no chão no lançamento | Calça larga: a distância da junta ao chão era fixa | `medir_joelho` mede o pano de cada um |
| Funciona num corpo, quebra em outro | Medida em metros | `npm run art:prova` |
| Dois modelos iguais saem com contagem diferente de triângulos | A simulação de tecido e o MPFB variam um pouco a cada rodada (cerca de 0,2%) | Teste com folga; não compare arquivos byte a byte |
| Folha ou prévia mostra o modelo antigo | Cache do navegador | Recarregar a página |

## Sobre as ferramentas

- **Não abra outro servidor** na 5000: veja antes se já há um.
- **Feche as guias do navegador sem uso** (D-112), só as suas, antes de gerar: a prévia 3D parada tira memória do Blender.
- Medida que o teste usa sai do modelo bom **e** do ruim, nunca de palpite. Prove que o teste falha no modelo antigo (`git show HEAD:public/3d/... > pasta/3d/...` e `MODELOS_3D=pasta`).
- Página de referência que bloqueia leitura automática (403, captcha): abra no Chrome ou use outra fonte; não insista.
- Python do Blender cria `__pycache__`: os scripts desligam isso; não versionar.
