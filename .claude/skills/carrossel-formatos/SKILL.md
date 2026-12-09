---
name: carrossel-formatos
description: Cria e publica carrossel para o Instagram @danieljennings usando os 5 formatos de retenção (cena contínua, linha que conduz, revelação no fim, zoom progressivo, do borrado ao nítido) e o visual editorial claro (papel, serifada terracota, etiquetas mono). Use quando o Daniel pedir um carrossel, um post em slides, "o assunto da hora" para o Instagram, ou citar esse modelo.
---

# Carrossel nos 5 formatos

O modelo veio de um post de referência sobre "5 formatos de carrossel que fazem a pessoa arrastar". A ideia central:
**o formato é uma mecânica de narrativa que obriga o dedo a ir para o próximo slide**, não um desenho. Nada de
ilustrar o nome do formato (por exemplo, desenhar um envelope para o formato de revelação). A mecânica tem de estar na
própria construção: a imagem que continua, o raciocínio que puxa o próximo slide, a frase que só fecha no fim.

## 1. Estratégia: escolha o formato pelo que o conteúdo precisa

| Formato (`format`) | Como funciona | Melhor para |
|---|---|---|
| `cena-continua` | Uma foto larga dividida entre os slides; quem vê o começo quer ver a cena inteira. | Antes e depois, resultado, uma história em sequência. |
| `linha` | **Linha de pensamento, não um traço desenhado.** Fotos reais da internet que se encadeiam numa jornada (ex.: campanha → vendedor na rua → agenda de papel → agenda cheia pela IA → visita → cliente satisfeito). Cada slide é uma etapa numerada no kicker ("1 · A CAMPANHA") e a legenda sob a foto faz a ponte para o próximo ("E QUEM FOI ATRÁS DELE? →"). | Raciocínio em etapas que leva a uma tese. |
| `revelacao` | A capa promete um recado e não entrega; o miolo segura a curiosidade; o recado só aparece no último. | Notícia com uma lição escondida, contraintuitivo. |
| `zoom` | Cada slide chega mais perto de uma frase (a frase cresce ou é quebrada em partes); ninguém para no meio de uma frase. | Uma frase forte, um número, um gancho emocional. |
| `nitido` | A mesma imagem, mais nítida a cada slide; mostra o resultado antes de explicar. | Print de número, tela, produto, dado surpreendente. |

Os formatos podem se combinar: por exemplo, `linha` para a estrutura com a lógica de `revelacao` no texto.

**Nunca ilustre o nome do formato** (nada de desenhar linha, envelope, lupa…). O formato vive na sequência das
imagens e no encadeamento do texto. As imagens têm de ser **fotos reais** escolhidas para conversar entre si.

### Roteiro de texto (prompt-modelo do post de referência, adaptado)
- **7 slides** (6 a 8 no máximo).
- **Slide 1, o gancho:** promete e **não entrega a resposta**. Um contraste ou um número que gera pergunta.
  Sem a barra de textos no topo da capa (preferência do Daniel): só o @ centralizado.
- **Slides 2 a 6:** **um passo por slide**. Um título curto, uma nota no visual e 2 ou 3 itens numerados, no máximo.
- **Último slide:** entrega a conclusão em uma frase memorável e cita as fontes.
- **Sem CTA do tipo "comente PALAVRA"** (o Daniel não quer). Se quiser fechar com algo além da frase, use uma
  pergunta reflexiva ou deixe só a frase.
- Formato livre, sem forçar lista de "X lições".

## 2. Assunto da hora (quando pedirem)
1. Pesquisar com WebSearch notícias das últimas 24–72 h ligadas aos temas do Daniel (liderança, vendas, IA, negócios).
   O Daniel prefere **vendas e IA**. Já recusou um tema de escândalo corporativo: evite fofoca ou escândalo pessoal.
2. **Checar cada número em duas fontes** e anotar a fonte de cada dado. Diferenciar dado de fornecedor com interesse
   comercial (ex.: Salesforce) de análise independente.
3. A legenda tem de dizer exatamente o que a fonte diz (ex.: "converteu 72% melhor" ≠ "comprou 72% mais").

## 3. Visual (já implementado em `scripts/build.py`)
- 1080×1350, fundo papel `#f3f2ee`, tinta `#151413`, acento terracota `#e0582b`.
- Títulos em **Instrument Serif** na cor de acento, com a palavra-chave em *itálico*. Corpo em **Inter**, com
  **negrito** nos termos-chave. Etiquetas, paginação ("02 / 07") e legendas pequenas em **JetBrains Mono** espaçada.
- Topo: paginação à esquerda e @danieljennings à direita. Kicker mono em terracota, título, filete cinza curto.
- Faixa visual no meio (foto, panorama ou frase em zoom) e itens numerados em círculos com número em itálico.
- O Daniel gosta de **fotos** nos slides do miolo (Unsplash com ID conhecido baixa bem do container).

## 4. Fluxo de produção
```bash
SK=.claude/skills/carrossel-formatos
python3 $SK/scripts/build.py spec.json saida/     # monta UMA tela larga (N×1080) com as camadas contínuas
node   $SK/scripts/render.js saida/               # fatia em slide1..N.png e gera preview.jpg
```
- O spec é JSON; veja `exemplos/spec-exemplo.json` (formato `linha`: IA no processo de vendas, visitas agendadas).
- Tipos de slide: `cover` (headline, subtitle, footer), `step` (kick, title, title_size, photo, blur, tag, note,
  phrase+zoom, caption, items), `final` (kick, message, closing, sources).
- Campos do formato: `panorama` + `panorama_slides` (cena contínua); `blur` em cada slide (nítido); `phrase` + `zoom`
  em cada slide (zoom). `linha` e `revelacao` não têm camada visual própria: vivem na escolha das fotos e no texto
  (kicker numerado + `caption` como ponte para o slide seguinte).
- Fotos: ID do Unsplash, URL https ou caminho local.
- Sempre **olhar o preview.jpg** antes de mostrar: o render avisa se algum título estourou (reduza `title_size`).
  Confira se o panorama não passa por cima de texto e se as fotos contam a jornada na ordem certa.

## 5. Publicação (só com aprovação explícita da prévia e da legenda)
1. Mostrar o `preview.jpg` (SendUserFile) e a legenda; perguntar antes de publicar.
2. `python3 $SK/scripts/publish.py saida/ legenda.txt` faz o seguinte:
   - confere em `/api/v1/accounts` se o Instagram está `isActive` e pega o `accountId` atual, que muda a cada reconexão;
   - faz o presign e o PUT de cada slide;
   - cria o post com `publishNow`;
   - acompanha até `published` e imprime a URL do post.
3. Se o Instagram estiver inativo: `GET /api/v1/connect/instagram?profileId=<id>` devolve o link que o Daniel precisa abrir.
4. Guardar os PNGs e o preview numa pasta `carrossel-<tema>/` do repositório e fazer o commit.
