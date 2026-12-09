---
name: carrossel-formatos
description: Cria e publica carrossel para o Instagram @danieljennings usando os 5 formatos de retenção (cena contínua, linha que conduz, revelação no fim, zoom progressivo, do borrado ao nítido) e o visual editorial claro (papel, serifada terracota, etiquetas mono). Use quando o Daniel pedir um carrossel, um post em slides, "o assunto da hora" para o Instagram, ou citar esse modelo.
---

# Carrossel nos 5 formatos

O modelo veio de um post de referência sobre "5 formatos de carrossel que fazem a pessoa arrastar". A ideia central:
**o formato é uma mecânica de narrativa que obriga o dedo a ir para o próximo slide**, não um desenho. Nada de
ilustrar o nome do formato (por exemplo, desenhar um envelope para o formato de revelação). A mecânica tem de estar na
própria construção: a imagem que continua, a linha que atravessa, a frase que só fecha no fim.

## 1. Estratégia: escolha o formato pelo que o conteúdo precisa

| Formato (`format`) | Como funciona | Melhor para |
|---|---|---|
| `cena-continua` | Uma foto larga dividida entre os slides; quem vê o começo quer ver a cena inteira. | Antes e depois, resultado, uma história em sequência. |
| `linha` | Um traço contínuo atravessa os slides. O olho segue a linha e o dedo segue o olho. A linha termina na conclusão. | Raciocínio em etapas que leva a uma tese ou a uma oferta. |
| `revelacao` | A capa promete um recado e não entrega; o miolo segura a curiosidade; o recado só aparece no último. | Notícia com uma lição escondida, contraintuitivo. |
| `zoom` | Cada slide chega mais perto de uma frase (a frase cresce ou é quebrada em partes); ninguém para no meio de uma frase. | Uma frase forte, um número, um gancho emocional. |
| `nitido` | A mesma imagem, mais nítida a cada slide; mostra o resultado antes de explicar. | Print de número, tela, produto, dado surpreendente. |

Os formatos podem se combinar: por exemplo, `linha` para a estrutura com a lógica de `revelacao` no texto.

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
- Faixa visual no meio (foto, panorama, linha, frase em zoom) e itens numerados em círculos com número em itálico.
- O Daniel gosta de **fotos** nos slides do miolo (Unsplash com ID conhecido baixa bem do container).

## 4. Fluxo de produção
```bash
SK=.claude/skills/carrossel-formatos
python3 $SK/scripts/build.py spec.json saida/     # monta UMA tela larga (N×1080) com as camadas contínuas
node   $SK/scripts/render.js saida/               # fatia em slide1..N.png e gera preview.jpg
```
- O spec é JSON; veja `exemplos/spec-exemplo.json` (formato `linha`, tema IA e vendas).
- Tipos de slide: `cover` (headline, subtitle, footer), `step` (kick, title, title_size, photo, blur, tag, note,
  phrase+zoom, caption, items), `final` (kick, message, closing, sources).
- Campos do formato: `panorama` + `panorama_slides` (cena contínua); `line_end_slide/x/y` (linha); `blur` em cada
  slide (nítido); `phrase` + `zoom` em cada slide (zoom). `revelacao` não tem camada visual própria: é texto.
- Fotos: ID do Unsplash, URL https ou caminho local.
- Sempre **olhar o preview.jpg** antes de mostrar: o render avisa se algum título estourou (reduza `title_size`).
  Confira se a linha ou o panorama não passam por cima de texto.

## 5. Publicação (só com aprovação explícita da prévia e da legenda)
1. Mostrar o `preview.jpg` (SendUserFile) e a legenda; perguntar antes de publicar.
2. `python3 $SK/scripts/publish.py saida/ legenda.txt` faz o seguinte:
   - confere em `/api/v1/accounts` se o Instagram está `isActive` e pega o `accountId` atual, que muda a cada reconexão;
   - faz o presign e o PUT de cada slide;
   - cria o post com `publishNow`;
   - acompanha até `published` e imprime a URL do post.
3. Se o Instagram estiver inativo: `GET /api/v1/connect/instagram?profileId=<id>` devolve o link que o Daniel precisa abrir.
4. Guardar os PNGs e o preview numa pasta `carrossel-<tema>/` do repositório e fazer o commit.
