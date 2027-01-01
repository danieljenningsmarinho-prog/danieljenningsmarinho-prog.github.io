import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import app, { avisar, normalizar } from "../src/index.ts";
import { paraLocal } from "../src/tempo.ts";
import type { Env } from "../src/tipos.ts";

const MIN = 60_000, HORA = 60 * MIN, SP = "America/Sao_Paulo";
const ANA = "5548911112222", BETO = "5548933334444";
let mf: Miniflare, env: Env, seq = 0;
let enviados: { url: string; corpo: any }[] = [];
let claude: any, pedidoClaude: any, recusarTextoLivre = 0, recusarModelo = 0;

before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: "export default {}", d1Databases: ["DB"], compatibilityDate: "2026-12-01" }));
  const DB = (await mf.getD1Database("DB")) as unknown as D1Database;
  const sql = readFileSync(`${import.meta.dirname}/../migrations/0001_inicial.sql`, "utf8").replace(/--.*$/gm, "");
  for (const c of sql.split(";").map((x) => x.trim()).filter(Boolean)) await DB.prepare(c).run();
  env = {
    DB, AI: { run: async () => ({ text: " lembra de comprar pão " }) } as unknown as Ai,
    NOME: "Teste", FUSO: SP, MODELO: "claude-opus-5-6", TEMPLATE: "lembrete_pessoal", AVISOS: "30,15,0",
    PESSOAS: JSON.stringify([{ id: "a", nome: "Ana", telefone: "+" + ANA }, { id: "b", nome: "Beto", telefone: BETO }]),
    ZERNIO_API_KEY: "z", ZERNIO_ACCOUNT_ID: "conta", ZERNIO_WEBHOOK_SECRET: "segredo", ANTHROPIC_API_KEY: "c",
  };
  globalThis.fetch = (async (url: any, init: any) => {
    url = String(url?.url ?? url);
    if (url.startsWith("https://api.anthropic.com/")) {
      pedidoClaude = JSON.parse(init.body);
      return Response.json({
        id: "m", type: "message", role: "assistant", model: "x", stop_reason: "end_turn", usage: {},
        content: [{ type: "text", text: JSON.stringify(claude) }],
      });
    }
    if (url.includes("/whatsapp/media/")) return new Response("audio");
    const corpo = JSON.parse(init.body);
    const modelo = Boolean(corpo.template || corpo.templateName);
    const erro = modelo ? recusarModelo : recusarTextoLivre;
    if (erro) return new Response("recusado", { status: erro });
    enviados.push({ url, corpo });
    return Response.json({ success: true });
  }) as typeof fetch;
});
after(() => mf.dispose());
beforeEach(async () => {
  for (const t of ["pessoas", "lembretes", "eventos", "mensagens"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
  enviados = []; recusarTextoLivre = recusarModelo = 0; claude = { acoes: [], resposta: "oi" }; pedidoClaude = null;
});

async function mandar(de: string, extra: any = {}, op: { id?: string; assinatura?: string } = {}) {
  const corpo = JSON.stringify({
    id: op.id ?? `ev${++seq}`, event: "message.received", account: { id: "conta" }, metadata: extra.metadata,
    message: {
      platform: "whatsapp", direction: "incoming", conversationId: `conv-${de}`, text: extra.text ?? null,
      attachments: extra.attachments ?? [], sender: { id: de, phoneNumber: `+${de}` },
    },
  });
  const assinatura = op.assinatura ?? createHmac("sha256", "segredo").update(corpo).digest("hex");
  const espera: Promise<any>[] = [];
  const r = await app.fetch(
    new Request("https://x/whatsapp", { method: "POST", body: corpo, headers: { "X-Zernio-Signature": assinatura } }) as any,
    env, { waitUntil: (p: Promise<any>) => espera.push(p) } as any,
  );
  await Promise.all(espera);
  return r.status;
}
const daqui = (ms: number) => paraLocal(Date.now() + ms, SP);
const criar = (x: any = {}) => ({ tipo: "criar", texto: "Comprar pão", para: "eu", avisos: [0], quando: daqui(HORA), repeticao: "nenhuma", dias: [], ...x });
const linhas = async () => (await env.DB.prepare("SELECT * FROM lembretes ORDER BY id").all<any>()).results;

test("nono dígito não atrapalha", () => {
  assert.equal(normalizar("+55 48 91111-2222"), normalizar("554811112222"));
  assert.notEqual(normalizar(ANA), normalizar(BETO));
});

test("recusa assinatura errada, ignora estranho e evento repetido", async () => {
  assert.equal(await mandar(ANA, { text: "oi" }, { assinatura: "0".repeat(64) }), 401);
  await mandar("5511900000000", { text: "oi" });
  assert.equal(enviados.length, 0);
  assert.equal(pedidoClaude, null);
  await mandar(ANA, { text: "oi" }, { id: "igual" });
  await mandar(ANA, { text: "oi" }, { id: "igual" });
  assert.equal(enviados.length, 1);
});

test("áudio cria lembrete e avisa na hora, uma vez só", async () => {
  claude = { acoes: [criar()], resposta: "" };
  await mandar("554811112222", { attachments: [{ type: "audio", url: "https://zernio.com/api/v1/whatsapp/media/1?accountId=conta" }] });
  assert.match(pedidoClaude.messages[0].content, /lembra de comprar pão/);
  assert.match(enviados[0].corpo.message, /Anotado: \*Comprar pão\*/);

  enviados = [];
  await avisar(env, Date.now() + 30 * MIN);
  assert.equal(enviados.length, 0);
  const hora = Date.now() + 61 * MIN;
  await Promise.all([avisar(env, hora), avisar(env, hora)]);
  await avisar(env, hora + MIN);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].corpo.buttons.length, 3);
  assert.equal((await linhas())[0].status, "enviado");
});

test("lembrete para quem nunca escreveu sai pelo modelo; depois botão sem id funciona e avisa quem pediu", async () => {
  claude = { acoes: [criar({ para: "parceiro", texto: "Levar\n o carro" })], resposta: "" };
  await mandar(ANA, { text: "lembra o Beto" });
  assert.match(enviados[0].corpo.message, /Vou avisar Beto/);
  enviados = [];
  await avisar(env, (await linhas())[0].evento);
  assert.equal(enviados[0].corpo.participantId, BETO);
  assert.deepEqual(enviados[0].corpo.templateParams, ["Beto", "Levar o carro (pedido de Ana) 🕒 É agora!"]);

  enviados = [];
  await mandar(BETO, { text: "Feito", metadata: { buttonPayload: "Feito" } });
  assert.equal((await linhas())[0].status, "feito");
  assert.ok(enviados.some((e) => e.url.includes(ANA) && /Beto fez/.test(e.corpo.message)));
  assert.ok(enviados.some((e) => e.url.includes(BETO) && /Feito/.test(e.corpo.message)));
});

test("janela de 24h fechada usa o modelo com os botões", async () => {
  claude = { acoes: [criar({ quando: daqui(30 * HORA) })], resposta: "" };
  await mandar(ANA, { text: "x" });
  enviados = [];
  await avisar(env, Date.now() + 31 * HORA);
  const m = enviados[0].corpo.template.elements[0];
  assert.equal(m.name, "lembrete_pessoal");
  assert.match(m.components[1].parameters[0].payload, /^feito:\d+$/);
});

test("falha no envio tenta de novo; depois de desistir avisa quem pediu", async () => {
  claude = { acoes: [criar({ para: "parceiro" })], resposta: "" };
  await mandar(ANA, { text: "x" });
  enviados = [];
  recusarModelo = 500;
  const hora = Date.now() + 61 * MIN;
  await avisar(env, hora);
  assert.equal((await linhas())[0].status, "ativo");
  for (let i = 1; i < 15; i++) await avisar(env, hora + i * MIN);
  assert.equal((await linhas())[0].status, "falhou");
  assert.match(enviados[0].corpo.message, /Não consegui avisar Beto/);
});

test("texto livre recusado cai para o modelo; erro 500 não", async () => {
  claude = { acoes: [criar()], resposta: "" };
  await mandar(ANA, { text: "x" });
  enviados = [];
  recusarTextoLivre = 500;
  await avisar(env, Date.now() + 61 * MIN);
  assert.equal(enviados.length, 0);
  recusarTextoLivre = 400;
  await avisar(env, Date.now() + 62 * MIN);
  assert.ok(enviados[0].corpo.template);
});

test("repetição continua depois do feito; adiar cria aviso avulso", async () => {
  claude = { acoes: [criar({ repeticao: "semanal", dias: [0, 1, 2, 3, 4, 5, 6] })], resposta: "" };
  await mandar(ANA, { text: "todo dia" });
  await avisar(env, Date.now() + 61 * MIN);
  const [l] = await linhas();
  assert.equal(l.status, "ativo");
  assert.ok(l.proximo > Date.now() + 23 * HORA);
  await mandar(ANA, { metadata: { interactiveId: `feito:${l.id}` } });
  assert.equal((await linhas())[0].status, "ativo");
  await mandar(ANA, { metadata: { interactiveId: `hora:${l.id}` } });
  const todas = await linhas();
  assert.equal(todas.length, 2);
  assert.equal(todas[1].repeticao, "nenhuma");
});

test("adiar para amanhã mantém a hora", async () => {
  claude = { acoes: [criar()], resposta: "" };
  await mandar(ANA, { text: "x" });
  await avisar(env, Date.now() + 61 * MIN);
  const [antes] = await linhas();
  await mandar(ANA, { metadata: { interactiveId: `amanha:${antes.id}` } });
  const [depois] = await linhas();
  assert.equal(depois.status, "ativo");
  assert.equal(depois.inicio.slice(11), antes.inicio.slice(11));
  assert.equal(depois.inicio.slice(0, 10), daqui(24 * HORA).slice(0, 10));
});

test("recado sai no minuto seguinte e não fica pendente", async () => {
  claude = { acoes: [{ tipo: "recado", texto: "Já cheguei" }, criar({ para: "ambos" })], resposta: "" };
  await mandar(ANA, { text: "x" });
  enviados = [];
  await avisar(env, Date.now() + 1000);
  assert.equal(enviados.length, 1);
  assert.match(enviados[0].corpo.templateParams[1], /Já cheguei/);
  assert.equal((await linhas())[0].status, "feito");
  assert.equal((await linhas()).length, 2);
});

test("avisa 30 min antes, 15 min antes e na hora; ninguém é avisado ao anotar", async () => {
  claude = { acoes: [criar({ para: "parceiro", avisos: [], quando: daqui(3 * HORA) })], resposta: "" };
  await mandar(ANA, { text: "lembra o Beto" });
  assert.equal(enviados.length, 1);
  assert.ok(enviados[0].url.includes(ANA));
  const { evento } = (await linhas())[0];
  enviados = [];
  const vistos: number[] = [];
  for (let m = -60; m <= 30; m++) {
    await avisar(env, evento + m * MIN);
    if (enviados.length) vistos.push(m);
    enviados = [];
  }
  assert.deepEqual(vistos, [-30, -15, 0]);
  assert.equal((await linhas())[0].status, "enviado");
});

test("criado em cima da hora pula os avisos que já passaram", async () => {
  claude = { acoes: [criar({ avisos: [], quando: daqui(20 * MIN) })], resposta: "" };
  await mandar(ANA, { text: "x" });
  const [l] = await linhas();
  assert.equal(l.proximo, l.evento - 15 * MIN);
});

test("dos dois: avisa ambos, tenta só quem faltou, e um feito encerra para os dois", async () => {
  claude = { acoes: [criar({ para: "ambos", avisos: [], quando: daqui(3 * HORA) })], resposta: "" };
  await mandar(ANA, { text: "x" });
  const { id, evento } = (await linhas())[0];
  enviados = [];
  recusarModelo = 500; // Beto nunca escreveu: depende do modelo
  await avisar(env, evento - 30 * MIN);
  assert.equal(enviados.length, 1);
  recusarModelo = 0;
  await avisar(env, evento - 29 * MIN);
  assert.equal(enviados.length, 2);
  assert.equal(enviados[1].corpo.participantId, BETO);
  enviados = [];
  await mandar(BETO, { metadata: { buttonPayload: "Feito" } });
  assert.ok(enviados.some((e) => e.url.includes(ANA) && /Beto fez/.test(e.corpo.message)));
  enviados = [];
  await avisar(env, evento);
  assert.equal(enviados.length, 0);
  assert.equal((await linhas()).find((l: any) => l.id === id).status, "feito");
});

test("repetido: feito antes da hora cala só o resto de hoje", async () => {
  claude = { acoes: [criar({ avisos: [], quando: daqui(3 * HORA), repeticao: "semanal", dias: [0, 1, 2, 3, 4, 5, 6] })], resposta: "" };
  await mandar(ANA, { text: "x" });
  const { id, evento } = (await linhas())[0];
  await avisar(env, evento - 30 * MIN);
  await mandar(ANA, { metadata: { interactiveId: `feito:${id}` } });
  enviados = [];
  await avisar(env, evento);
  assert.equal(enviados.length, 0);
  const [l] = await linhas();
  assert.equal(l.evento, evento + 24 * HORA);
  await avisar(env, l.proximo);
  assert.match(enviados[0].corpo.template.elements[0].components[0].parameters[1].text, /Faltam 30 minutos/);
});

test("surpresa: um não vê nem mexe no que é só do outro", async () => {
  claude = { acoes: [criar({ texto: "Comprar presente do Beto" })], resposta: "" };
  await mandar(ANA, { text: "x" });
  const [l] = await linhas();
  claude = { acoes: [{ tipo: "listar" }, { tipo: "cancelar", id: l.id }], resposta: "" };
  enviados = [];
  await mandar(BETO, { text: "lista" });
  assert.doesNotMatch(pedidoClaude.messages[0].content, /presente/);
  assert.doesNotMatch(enviados[0].corpo.message, /presente/);
  assert.equal((await linhas())[0].status, "ativo");
});

test("horário passado não vira lembrete; erro da IA avisa a pessoa", async () => {
  claude = { acoes: [criar({ quando: daqui(-HORA) })], resposta: "" };
  await mandar(ANA, { text: "x" });
  assert.match(enviados[0].corpo.message, /já passou/);
  assert.equal((await linhas()).length, 0);
  claude = "inválido";
  enviados = [];
  await mandar(ANA, { text: "x" });
  assert.match(enviados[0].corpo.message, /Deu um erro/);
});

test("remarcar, cancelar e listar", async () => {
  claude = { acoes: [criar()], resposta: "" };
  await mandar(ANA, { text: "x" });
  const id = (await linhas())[0].id;
  claude = { acoes: [{ tipo: "remarcar", id, quando: daqui(5 * HORA) }], resposta: "" };
  await mandar(ANA, { text: "x" });
  assert.match(enviados.at(-1)!.corpo.message, /Remarcado/);
  claude = { acoes: [{ tipo: "listar" }], resposta: "" };
  await mandar(ANA, { text: "x" });
  assert.match(enviados.at(-1)!.corpo.message, /\*Ana\*\n• Comprar pão/);
  claude = { acoes: [{ tipo: "cancelar", id }], resposta: "" };
  await mandar(ANA, { text: "x" });
  await avisar(env, Date.now() + 6 * HORA);
  assert.match(enviados.at(-1)!.corpo.message, /Cancelado/);
});
