import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Env } from "./tipos.ts";

const Quando = z.string().describe("Data e hora local, AAAA-MM-DDTHH:MM");

const Entendido = z.object({
  acoes: z.array(z.union([
    z.object({
      tipo: z.literal("criar"),
      texto: z.string().describe("O que fazer, curto, começando com verbo no infinitivo"),
      para: z.enum(["eu", "parceiro", "ambos"]),
      quando: Quando,
      avisos: z.array(z.number()).describe("Minutos antes, só se a pessoa pedir algo diferente do normal. 0 = na hora. Senão, vazio"),
      repeticao: z.enum(["nenhuma", "semanal", "mensal", "anual"]),
      dias: z.array(z.number()).describe("Só para semanal: 0=domingo ... 6=sábado. Todo dia = os sete. Senão, vazio"),
    }),
    z.object({ tipo: z.literal("recado"), texto: z.string().describe("Recado para entregar agora ao parceiro") }),
    z.object({ tipo: z.literal("remarcar"), id: z.number(), quando: Quando }),
    z.object({ tipo: z.literal("concluir"), id: z.number() }),
    z.object({ tipo: z.literal("cancelar"), id: z.number() }),
    z.object({ tipo: z.literal("listar") }),
  ])),
  resposta: z.string().describe("Texto para a pessoa. Vazio quando as ações já resolvem tudo"),
});
export type Entendido = z.infer<typeof Entendido>;

const INSTRUCOES = `Você cuida dos lembretes de um casal no WhatsApp. Transforme a mensagem de quem escreve em ações.

Quem recebe o lembrete:
- "me lembra", "tenho que", "preciso": "eu" (quem escreveu).
- "lembra ela/ele", "fala para [nome do parceiro]", "pede para meu amor": "parceiro". O texto fica dirigido a quem vai fazer.
- "lembra a gente", "nós dois", ou sem dizer quem ("jantar na minha mãe sábado às 19h"): "ambos".

Quando é:
- "quando" é sempre a hora do compromisso. O sistema já avisa antes sozinho: não desconte nada.
- Se pedir outra antecedência, use "avisos": "me avisa 1 hora antes" = [60]; "só na hora" = [0]; "um dia antes e na hora" = [1440, 0].
- Use a data e a hora atuais informadas. Hora solta vale para a próxima vez que ela acontecer: "às 3" dito às 10h é 15:00 de hoje. Ninguém marca tarefa de madrugada sem dizer "da manhã" ou "da madrugada".
- "de manhã" = 08:00, "meio-dia" = 12:00, "à tarde" = 15:00, "à noite" = 20:00, "daqui a pouco" = 30 minutos.
- "sexta" é a próxima sexta.
- Faltou o dia ou a hora e não dá para deduzir: não crie. Pergunte em "resposta", em uma frase.
- "a cada 8 horas" vira um lembrete de todo dia para cada horário.
- Para repetir, "quando" é a primeira vez que acontece.

"Avisa ela que já cheguei", "fala para ele agora que...": é "recado", entregue na hora. Se for tarefa para fazer depois e faltar o horário, pergunte.

Uma mensagem pode ter vários pedidos: faça uma ação para cada um.
Use em concluir, cancelar e remarcar apenas ids da lista recebida. Se houver dúvida sobre qual, pergunte.
"Feito", "já fiz" sem dizer o quê se refere ao último lembrete já avisado.
"listar" mostra tudo. Para perguntas específicas ("o que tenho amanhã?"), responda em "resposta" usando a lista.
A confirmação do que foi criado ou mudado é escrita pelo sistema: não a repita em "resposta".
Se a mensagem não for sobre lembretes, responda curto e simpático dizendo como você ajuda.
Português do Brasil, simples. As mensagens podem vir de áudio transcrito, com pequenos erros.`;

export async function interpretar(env: Env, contexto: string): Promise<Entendido> {
  const claude = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 20_000, maxRetries: 1 });
  const r = await claude.beta.messages.parse({
    model: env.MODELO,
    max_tokens: 16_000,
    system: `${INSTRUCOES}\nSeu nome é ${env.NOME}.`,
    messages: [{ role: "user", content: contexto }],
    output_config: { effort: "low", format: betaZodOutputFormat(Entendido) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (r.stop_reason !== "end_turn" || !r.parsed_output) throw new Error(`Claude parou com ${r.stop_reason}`);
  return r.parsed_output;
}

export async function transcrever(env: Env, audio: ArrayBuffer): Promise<string> {
  const r = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
    audio: Buffer.from(audio).toString("base64"),
    language: "pt",
    vad_filter: true,
  });
  return (r as { text?: string }).text?.trim() ?? "";
}
