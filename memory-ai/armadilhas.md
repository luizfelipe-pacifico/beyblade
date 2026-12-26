# Armadilhas que já custaram rodadas

| Sintoma | Causa | Saída |
| --- | --- | --- |
| Perna "quebrada", joelho para o lado | Giro livre entre poses | Resolver como dobradiça e testar todos os quadros |
| Peito e músculos marcados na roupa | Corpo atlético do MPFB e roupa que segue a pele | `muscle` até 0,2 e folga da roupa |
| Cabeça quadrada de perfil | Nuca descendo até a linha do maxilar | Crânio acaba no lóbulo |
| Nariz some de frente | Luz suave apaga o relevo | Plano de sombra ao lado do dorso |
| Dedos dentro do cabo | Punho fechado genérico | `pegada` |
| Lançador e bey "arredondados" | Alisamento de normais igual ao da pele | `quinas` |
| Bey fora da mão em um clipe | Osso sem quadro-chave guarda a pose do clipe anterior | Limpar a pose entre clipes |
| Coxa atravessa a barra | Mola não sabe da perna | `_na_coxa` |
| Funciona num corpo, quebra em outro | Medida em metros | `npm run art:prova` |
| Dois modelos iguais saem com contagem diferente de triângulos | A simulação de tecido e o MPFB variam um pouco a cada rodada (cerca de 0,2%) | Teste com folga; não compare arquivos byte a byte |
| Folha ou prévia mostra o modelo antigo | Cache do navegador | Recarregar a página |

## Sobre as ferramentas

- **Não abra outro servidor** na 5000: veja antes se já há um.
- Medida que o teste usa sai do modelo bom **e** do ruim, nunca de palpite. Prove que o teste falha no modelo antigo (`git show HEAD:public/3d/... > pasta/3d/...` e `MODELOS_3D=pasta`).
- Página de referência que bloqueia leitura automática (403, captcha): abra no Chrome ou use outra fonte; não insista.
- Python do Blender cria `__pycache__`: os scripts desligam isso; não versionar.
