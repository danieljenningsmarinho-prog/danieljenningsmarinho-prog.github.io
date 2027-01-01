# Lembretes do casal no WhatsApp

Duas pessoas mandam texto ou áudio para um número e ele avisa 30 minutos antes, 15 minutos antes e na hora.
Ninguém é avisado quando o lembrete é criado: só quem escreveu recebe a confirmação.

## O que dá para dizer

- "Me lembra de ligar pro banco às 3": avisa só você.
- "Lembra ela de buscar o bolo sexta às 18h": avisa só a outra pessoa.
- "Jantar na minha mãe sábado às 19h": avisa os dois. Um "Feito" encerra para os dois.
- "Todo dia às 8 tomar remédio", "todo dia 10 pagar o aluguel".
- "Me avisa 1 hora antes": troca os avisos de 30/15/0.
- "Avisa ela que já cheguei": recado entregue em até um minuto.
- "Lista", "cancela o dentista", "passa para segunda", "feito".

Cada um só vê o que pediu ou vai receber.

## Como funciona

WhatsApp ⇄ Zernio (API oficial da Meta) ⇄ Cloudflare Worker, que usa Whisper para ouvir o áudio,
Claude para entender o pedido, um banco D1 para guardar e um relógio que roda a cada minuto.

Fora da janela de 24h desde a última mensagem da pessoa, o WhatsApp exige um modelo aprovado: `lembrete_pessoal`.

## Instalação

1. `npm install`
2. `npx wrangler d1 create lembretes` e copie o `database_id` para `wrangler.jsonc`.
3. `npx wrangler d1 migrations apply lembretes --remote`
4. Segredos, com `npx wrangler secret put NOME` ou pelo painel do Cloudflare. **Nunca no repositório, que é público.**
   - `PESSOAS`: `[{"id":"a","nome":"Maria","telefone":"5548900000000"},{"id":"b","nome":"João","telefone":"5548900000001"}]`
   - `ZERNIO_API_KEY`, `ZERNIO_ACCOUNT_ID`, `ANTHROPIC_API_KEY`
   - `ZERNIO_WEBHOOK_SECRET`: uma senha longa inventada.
5. `npm run deploy`
6. `node scripts/configurar-zernio.ts https://ENDERECO-DO-WORKER`

`NOME`, `FUSO`, `AVISOS` e `MODELO` ficam em `wrangler.jsonc`.

## Testes

- `npm test`: regras, horários, envios e falhas, com WhatsApp e Claude simulados.
- `node scripts/testar-frases.ts`: frases reais no Claude (precisa da chave, custa centavos).

## Referências estudadas

[whatsapp-agentkit](https://github.com/soyenriquerocha/whatsapp-agentkit), [inkling](https://github.com/inklingfree/inkling) e
[Todobot](https://github.com/buzagloidan/todobot). O código daqui foi escrito do zero.
