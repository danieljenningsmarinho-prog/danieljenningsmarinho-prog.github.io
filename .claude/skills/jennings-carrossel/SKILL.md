---
name: jennings-carrossel
description: Jennings Carrossel. Cria e publica carrossel para o Instagram @danieljennings usando os 5 formatos de retenção (cena contínua, linha de pensamento, revelação no fim, zoom progressivo, do borrado ao nítido), as 5 regras de design que fazem a pessoa parar no slide (leitura, formato 4:5, contraste, função por slide, imagem integrada) e o visual editorial claro (papel, serifada terracota, etiquetas mono). Use quando o Daniel pedir um carrossel, um post em slides, "o assunto da hora" para o Instagram, citar esse modelo, ou pedir "Jennings carrossel". Também faz o radar da semana (temas já feitos, horários livres, pautas do nicho) para planejar um carrossel por dia.
---

# Jennings Carrossel

Tudo o que é preciso para criar, revisar e publicar um carrossel no Instagram @danieljennings: estratégia
(seção 1), roteiro, pesquisa do assunto (seção 2), visual e regras de design (seção 3), produção (seção 4),
publicação (seção 5), preferências do Daniel (seção 6) e o que funciona ou é bloqueado no container (seção 7).


Duas referências formam esta skill: a de **estratégia** (5 formatos de narrativa) e a de **design** (5 regras de
revisão, seção 3.1). O modelo de estratégia veio de um post de referência sobre "5 formatos de carrossel que fazem a pessoa arrastar". A ideia central:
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

### 2.1 Radar da semana (antes de planejar vários posts)
Ideia vinda do post de referência da @erickcastilio.ia (instagram.com/p/DgtHWibIdMZ, "time de conteúdo no Claude"):
antes de escrever, fazer um **radar** do que está em alta no nicho e organizar a semana de posts. Os slides desse
post não carregaram no container (CDN do Instagram bloqueado); a seção foi montada a partir da legenda.

1. **Radar da conta:** `python3 $SK/scripts/radar.py [--dias 7]` lista:
   - os temas já feitos (capa de cada `carrossel-*/spec.json`), para não repetir assunto;
   - as fotos já usadas;
   - os posts já agendados no Zernio;
   - o melhor horário de cada dia dos próximos N dias (best-time da conta, em horário de Brasília), marcado como
     livre, ocupado ou já passou.
2. **Radar do nicho:** WebSearch (`extended`) nas frentes do Daniel: vendas, atendimento com IA, IA nos processos,
   liderança. Procure notícia das últimas 72 h, pesquisa nova com número e caso de empresa (antes/depois).
   Reels em alta não dá para raspar do container: se o Daniel quiser essa camada, peça prints ou links dos Reels.
3. **Quadro de pautas:** para cada pauta, uma linha com:
   - tema;
   - gancho (a frase da capa);
   - dado principal, já checado em duas fontes;
   - formato (seção 1);
   - por que agora;
   - dia e horário livre do radar.
   Não repita tema da lista "já feito". Varie o ângulo na semana: dado novo, caso real, objeção do cliente,
   tendência e processo.
4. **Semana:** um carrossel por slot livre. Monte todos, mostre a prévia e a legenda de cada um e agende só os
   aprovados (`publish.py ... --at`). Rode o radar de novo no fim para conferir a agenda.

## 3. Visual (já implementado em `scripts/build.py`)
- 1080×1350, fundo papel `#f3f2ee`, tinta `#151413`, acento terracota `#e0582b` (títulos) e `#b5401a` (texto pequeno).
- Títulos em **Instrument Serif** na cor de acento, com a palavra-chave em *itálico*. Corpo em **Inter**, com
  **negrito** nos termos-chave. Etiquetas, paginação ("02 / 07") e legendas pequenas em **JetBrains Mono** espaçada.
- Topo: paginação à esquerda e @danieljennings à direita. Kicker mono em terracota, título, filete cinza curto.
- Faixa visual no meio (foto, panorama ou frase em zoom) e itens numerados em círculos com número em itálico.
- O Daniel gosta de **fotos** nos slides do miolo (Unsplash com ID conhecido baixa bem do container).

### 3.1 As 5 regras de design (revisão obrigatória antes de mostrar a prévia)
Vieram do segundo post de referência ("carrossel que flopa vs. carrossel que viraliza"): conteúdo bom não salva
carrossel em que a pessoa não para no primeiro slide, e quase sempre o problema é de design, não de assunto.

| # | Errado | Certo | Como esta skill garante |
|---|---|---|---|
| 1 | Ignora o jeito que a gente lê | **Ordem natural de leitura**: da esquerda pra direita, de cima pra baixo. Primeiro o que deve ser lido primeiro (título grande no alto), depois o apoio. | Hierarquia fixa: kicker → título → visual → itens. Nunca pôr a informação principal embaixo ou num canto. |
| 2 | Formato quadrado (1080×1080) ou deitado | **Vertical 4:5 (1080×1350)**: mais tela no celular, mais atenção. | `build.py` só gera 1080×1350. |
| 3 | Não pensa no contraste (texto cinza no fundo escuro, cor que some com brilho baixo) | **Cores fortes e fáceis de ler**: no mínimo 4.5:1 em texto pequeno e 3:1 em texto ≥ 32 px. | `render.js` mede o contraste de cada texto e avisa "CONTRASTE BAIXO". O terracota claro `#e0582b` (3.35:1) só vai em título grande; texto pequeno usa `#b5401a` e o cinza `#6a665f`. Texto sobre foto não é medido: confira no olho. |
| 4 | Não segue uma estrutura (gancho sem graça, sem motivo pra arrastar, vende antes de ajudar, informação solta) | **Cada slide tem uma função**: 1 para o scroll → 2–3 despertam interesse com exemplo → 4–5 seguram a atenção com algo visual → miolo com informação prática → último fecha. | Escrever a função de cada slide antes do texto (ver Roteiro). Se um slide não tem função, corte. Ajudar antes de vender. |
| 5 | Imagem chapada (fundo diferente, sem sombra, parece colada) | **Imagem integrada**, com o mesmo fundo, luz e sombra: parece profissional. | Foto sempre dentro de card arredondado com sombra suave sobre o papel; nada de recorte jogado sem sombra. |

Para mostrar um erro e o acerto lado a lado, use o slide `compare` (Errado ✕ em cinza em cima, Certo ✓ em tinta
forte embaixo, com foto opcional em cada metade; a foto do "errado" sai em preto e branco).

Sobre CTA: a referência de design fecha com um "CTA simples". Para o Daniel isso **nunca** é "comente PALAVRA".
Use uma frase de fechamento forte e, se quiser, um convite leve (salvar o post para revisar depois ou uma pergunta
reflexiva).

## 4. Fluxo de produção
```bash
SK=.claude/skills/jennings-carrossel
python3 $SK/scripts/build.py spec.json saida/     # monta UMA tela larga (N×1080) com as camadas contínuas
node   $SK/scripts/render.js saida/               # fatia em slide1..N.png e gera preview.jpg
```
- O spec é JSON; veja `exemplos/spec-exemplo.json` (formato `linha`: IA no processo de vendas, visitas agendadas).
- Tipos de slide: `cover` (headline, subtitle, footer), `step` (kick, title, title_size, photo, blur, tag, note,
  phrase+zoom, caption, items), `compare` (wrong {label, text, photo}, right {label, text, photo}),
  `final` (kick, message, closing, sources).
- Campos do formato: `panorama` + `panorama_slides` (cena contínua); `blur` em cada slide (nítido); `phrase` + `zoom`
  em cada slide (zoom). `linha` e `revelacao` não têm camada visual própria: vivem na escolha das fotos e no texto
  (kicker numerado + `caption` como ponte para o slide seguinte).
- Fotos: ID do Unsplash, URL https ou caminho local.
- Sempre **olhar o preview.jpg** antes de mostrar e passar pelas 5 regras da seção 3.1. O render avisa se algum
  título estourou (reduza `title_size`) e se algum texto ficou com contraste baixo.
  Confira se o panorama não passa por cima de texto e se as fotos contam a jornada na ordem certa.

## 5. Publicação (só com aprovação explícita da prévia e da legenda)
1. Mostrar o `preview.jpg` (SendUserFile) e a legenda; perguntar antes de publicar.
2. `python3 $SK/scripts/publish.py saida/ legenda.txt` faz o seguinte:
   - confere em `/api/v1/accounts` se o Instagram está `isActive` e pega o `accountId` atual, que muda a cada reconexão;
   - faz o presign e o PUT de cada slide;
   - cria o post com `publishNow`;
   - acompanha até `published` e imprime a URL do post.
3. **Agendar** (quando ele pedir "amanhã", "no melhor horário" etc.): veja o melhor horário da conta em
   `GET /api/v1/analytics/best-time?platform=instagram&accountId=<id>` (`day_of_week` 0 = segunda; `hour` em UTC;
   Brasília = UTC−3; amostra pequena, então diga quantos posts sustentam o horário) e rode
   `publish.py saida/ legenda.txt --at AAAA-MM-DDTHH:MM:00` (horário de Brasília). Confira com `GET /api/v1/posts/<id>`.
4. Se o Instagram estiver inativo: `GET /api/v1/connect/instagram?profileId=<id>` devolve o link que o Daniel precisa abrir.
5. Guardar os PNGs e o preview numa pasta `carrossel-<tema>/` do repositório e fazer o commit.

## 6. Preferências do Daniel (acumuladas)
- **Capa sem a barra de 3 textos no topo** ("Liderança com Propósito" / @ / data): só o @danieljennings centralizado.
- **Formato livre**: não forçar "5 lições" nem lista de lições.
- **Fotos reais** na capa ou no miolo, não só tipografia. Em carrossel sobre uma pessoa, o rosto dela não precisa
  aparecer em todos os slides: use fotos temáticas no meio.
- **Nada de ilustrar o nome do formato** (envelope, linha desenhada). O formato é mecânica de narrativa.
- **Sem "comente PALAVRA"** em nenhum lugar (slide nem legenda).
- **Temas preferidos: vendas e IA**, com o ângulo de **processo**: campanha com nome bonito não vende sem processo;
  a IA precisa estar nos processos; o vendedor deve receber **visitas pré-agendadas (dia e hora)**, não endereços;
  a IA tira dele o agendamento e o pós-venda. Evitar escândalo e fofoca corporativa.
- Assinatura sempre @danieljennings. Nunca usar nome ou logo de outra marca (por exemplo, Forbes) como se fosse dele.
- **Mostrar a prévia e a legenda e pedir aprovação** antes de publicar, mesmo quando ele disser "pra colocar agora".
- **Não repetir fotos** já usadas em carrosséis publicados: confira os `spec.json` das pastas `carrossel-*/`.
- Quando o conteúdo de um vídeo não estiver acessível, não inventar falas do autor: os conselhos são do Daniel,
  inspirados no tema, e o vídeo entra como crédito de inspiração na legenda.
- Legenda: texto corrido, curto, com o dado exato da fonte, a lista de fontes e 4 a 6 hashtags.

## 7. Operação no container (o que funciona e o que é bloqueado)
- **Imagens do Instagram:** desde 09/12/2026 o proxy recusa `scontent-*.cdninstagram.com`. O embed ainda dá a
  legenda; para ver os slides, peça prints ao Daniel.
- **Post de referência do Instagram:** `https://www.instagram.com/p/<código>/embed/captioned/` devolve o HTML com
  todos os slides em `edge_sidecar_to_children` (procure `display_url`) e a legenda. Baixe tudo e monte uma grade
  para ver. Não comite imagens de terceiros (o repositório é público); descreva o estilo no texto.
- **Fotos:** `images.unsplash.com/photo-<ID>?w=1200&q=80&fm=jpg` funciona. Monte uma folha de contatos das
  candidatas antes de escolher. `thumb.wikimedia.org` é bloqueado; `upload.wikimedia.org` e a API do Commons dão 429
  com frequência (espaçar cerca de 25 s); `pt.wikipedia.org` é bloqueado pelo proxy.
- **YouTube:** legenda, áudio, página e yt-dlp caem no bot-check. O oEmbed (`youtube.com/oembed?url=...`) dá o título;
  com ele, o WebSearch acha as falas em reportagens. Melhor pedir ao Daniel o resumo logo de início.
- **trends24.in** não responde do container; use WebSearch (modo `extended`) para o assunto da hora.
- **Zernio** (credencial injetada pelo proxy; use `Authorization: Bearer dummy`):
  - o `accountId` do Instagram muda a cada reconexão e às vezes volta `isActive=false` dias depois. `publish.py` já
    confere isso. Para reconectar: `GET /api/v1/connect/instagram?profileId=<id>` devolve o authUrl que o Daniel abre;
  - `media.zernio.com` não deixa baixar de volta: guarde as imagens locais.
- **Repost de Reel/vídeo:** peça o .mp4 ao Daniel. Se vier em AV1, reencode para H.264/AAC (`yuv420p`, `+faststart`)
  antes do presign. Poste com `mediaItems: [{type: "video", url}]` (sai como Reel em 1–2 min) e dê crédito ao autor.
- Ao terminar: PNGs, preview e `spec.json` em `carrossel-<tema>/` (com `.gitignore` contendo `.fotos/`), commit e
  push na branch de trabalho.
