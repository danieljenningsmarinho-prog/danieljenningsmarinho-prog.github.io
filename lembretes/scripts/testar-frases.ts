// Confere com o Claude de verdade se as frases do dia a dia são entendidas.
// Uso: ANTHROPIC_API_KEY=... node scripts/testar-frases.ts
import { interpretar, type Entendido } from "../src/ia.ts";
import type { Env } from "../src/tipos.ts";

const env = { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY, MODELO: process.env.MODELO ?? "claude-opus-5-6", NOME: "Amiel" } as Env;
const LEMBRETES = [
  { id: 7, texto: "Pagar a luz", para: "eu", falta: "concluir", ja_avisado_em: "2027-01-05T09:30" },
  { id: 9, texto: "Dentista", para: "ambos", quando: "2027-01-08T15:00", repete: "não" },
];
// Terça, 05/01/2027, 10:00. Quem escreve é o Daniel.
const casos: [string, (r: Entendido) => boolean][] = [
  ["me lembra de ligar pro banco às 3", (r) => criou(r, "eu", "2027-01-05T15:00")],
  ["lembra a Pamela de buscar o bolo sexta 6 da tarde", (r) => criou(r, "parceiro", "2027-01-08T18:00")],
  ["jantar na minha mãe sábado às 19h", (r) => criou(r, "ambos", "2027-01-09T19:00")],
  ["amor precisa tomar o remédio todo dia às 8 da manhã", (r) => criou(r, "parceiro", "2027-01-06T08:00") && r.acoes.length === 1 && (r.acoes[0] as any).dias.length === 7],
  ["reunião amanhã 14h, me avisa só 1 hora antes", (r) => criou(r, undefined, "2027-01-06T14:00") && String((r.acoes[0] as any).avisos) === "60"],
  ["tenho que levar o carro na oficina quinta", (r) => r.acoes.length === 0 && r.resposta.includes("?")],
  ["avisa a Pamela que já tô chegando", (r) => r.acoes.length === 1 && r.acoes[0].tipo === "recado"],
  ["feito", (r) => r.acoes.length === 1 && r.acoes[0].tipo === "concluir" && r.acoes[0].id === 7],
  ["passa o dentista pra segunda no mesmo horário", (r) => r.acoes[0]?.tipo === "remarcar" && r.acoes[0].id === 9 && r.acoes[0].quando === "2027-01-11T15:00"],
  ["cancela o dentista", (r) => r.acoes[0]?.tipo === "cancelar" && r.acoes[0].id === 9],
  ["o que tem marcado?", (r) => r.acoes[0]?.tipo === "listar" || /dentista/i.test(r.resposta)],
  ["todo dia 10 pagar o aluguel às 9 da manhã e daqui 20 minutos me lembra de tirar o bolo do forno", (r) => r.acoes.length === 2 && (r.acoes[0] as any).repeticao === "mensal" && (r.acoes[1] as any).quando === "2027-01-05T10:20"],
];

function criou(r: Entendido, para: string | undefined, quando: string): boolean {
  const a = r.acoes[0];
  return a?.tipo === "criar" && a.quando === quando && (!para || a.para === para);
}

const erros = await Promise.all(casos.map(async ([frase, ok]) => {
  const r = await interpretar(env, [
    "Agora: 2027-01-05T10:00 (terça-feira)", "Quem escreve: Daniel. Parceiro(a): Pamela.",
    `Lembretes:\n${JSON.stringify(LEMBRETES)}`, "Conversa recente:\n[]", `Mensagem nova:\n${frase}`,
  ].join("\n\n")).catch((e) => String(e));
  const passou = typeof r !== "string" && ok(r);
  console.log(passou ? "ok  " : "ERRO", frase, passou ? "" : JSON.stringify(r));
  return !passou;
}));
process.exit(erros.some(Boolean) ? 1 : 0);
