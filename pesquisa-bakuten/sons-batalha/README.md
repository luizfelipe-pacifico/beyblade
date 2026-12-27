# Sons de batalha

Sons próprios, sintetizados a partir de [`sons.json`](sons.json) ([`docs/arte/AUDIO.md`](../../docs/arte/AUDIO.md)). Para regerar:

```
node scripts/synth.js pesquisa-bakuten/sons-batalha/sons.json pesquisa-bakuten/sons-batalha/sons
```

| Arquivo | Duração | Quando toca | Como foi feito |
|---|---|---|---|
| [`lancamento.wav`](sons/lancamento.wav) | 1,1 s | Corda puxada e bey solta no estádio | Ruído com textura de dentes (ripcord) subindo de tom + motor acelerando + estalo de soltura |
| [`giro.wav`](sons/giro.wav) | 2 s (loop) | Enquanto a bey gira | Zumbido serrilhado com 3 vozes + chiado da ponta no chão + grave do motor. No jogo, variar o `playbackRate` com o RPM |
| `choque-leve-1.wav` a `-4.wav` | 0,2 s | Contato leve entre beys | Metal seco, quatro variações (`scripts/lib/rock.js`) |
| `choque-forte-1.wav` a `-4.wav` | 0,75 s | Golpe forte / smash | Dentes de metal batendo, arranhado e peso grave (`scripts/lib/rock.js`) |
| [`ring-out.wav`](sons/ring-out.wav) | 1,6 s | Bey expulsa do estádio | Giro caindo de tom, pancada no chão e sino de pontuação |
| [`parada.wav`](sons/parada.wav) | 2,2 s | Bey para de girar (sleep out) | Giro perdendo velocidade e oscilando, termina com batidas da bey tombando |
| [`coracao.wav`](sons/coracao.wav) | 0,6 s | Última chance (D-206), cada vez mais rápido | Dois graves curtos, tum-tum, com a pele do tambor |
| [`contagem.wav`](sons/contagem.wav) | 3,6 s | "3, 2, 1, Let it rip!" | Três bipes e um acorde de largada |
