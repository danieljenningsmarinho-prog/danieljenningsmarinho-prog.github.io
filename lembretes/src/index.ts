import { interpretar, transcrever, type Entendido } from "./ia.ts";
import { escreverData, escreverRepeticao, paraLocal, proximaVez, proximoAviso, somarDias } from "./tempo.ts";
import type { Env, Lembrete, Pessoa, Repeticao } from "./tipos.ts";
import { assinaturaValida, baixarAudio, enviarAviso, enviarTexto, janelaAberta, type Botao } from "./zernio.ts";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const MAX_TENTATIVAS = 15;

interface Evento {
  id: string;
  event: string;
  test?: boolean;
  message: {
    platform: string;
    direction: string;
    conversationId: string;
    text: string | null;
    attachments: { type: string; url?: string }[];
    sender: { id: string; phoneNumber?: string | null; businessScopedUserId?: string };
  };
  account: { id: string };
  metadata?: { standby?: boolean; interactiveId?: string; buttonPayload?: string };
}

// ── Pessoas ────────────────────────────────────────────────────────────────

/** Celular brasileiro aparece no WhatsApp com ou sem o 9 extra: compara sem ele. */
export function normalizar(telefone: string): string {
  const n = telefone.replace(/\D/g, "");
  return /^55\d{2}9\d{8}$/.test(n) ? n.slice(0, 4) + n.slice(5) : n;
}

async function carregarPessoas(env: Env): Promise<(Pessoa & { bsuid: string | null })[]> {
  const fixas = JSON.parse(env.PESSOAS) as { id: string; nome: string; telefone: string }[];
  const { results } = await env.DB.prepare("SELECT * FROM pessoas").all<Pessoa & { bsuid: string | null }>();
  return fixas.map((f) => {
    const salvo = results.find((r) => r.id === f.id);
    return {
      id: f.id, nome: f.nome, telefone: f.telefone.replace(/\D/g, ""),
      bsuid: salvo?.bsuid ?? null, conversa_id: salvo?.conversa_id ?? null, ultima_msg: salvo?.ultima_msg ?? 0,
    };
  });
}

// ── Mensagem recebida ──────────────────────────────────────────────────────

async function receber(env: Env, ev: Evento): Promise<void> {
  const agora = Date.now();
  const { sender } = ev.message;
  const pessoas = await carregarPessoas(env);
  const telefone = normalizar(sender.phoneNumber ?? sender.id);
  const eu = pessoas.find((p) => normalizar(p.telefone) === telefone)
    ?? pessoas.find((p) => p.bsuid && p.bsuid === sender.businessScopedUserId);
  if (!eu) return console.warn("mensagem de número não cadastrado, ignorada");
  const parceiro = pessoas.find((p) => p.id !== eu.id)!;

  eu.conversa_id = ev.message.conversationId;
  eu.ultima_msg = agora;
  await env.DB.prepare(
    `INSERT INTO pessoas (id, bsuid, conversa_id, ultima_msg) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT (id) DO UPDATE SET bsuid = COALESCE(?2, bsuid), conversa_id = ?3, ultima_msg = ?4`,
  ).bind(eu.id, sender.businessScopedUserId ?? null, eu.conversa_id, agora).run();

  try {
    const botao = ev.metadata?.interactiveId ?? ev.metadata?.buttonPayload;
    if (botao) {
      await enviarTexto(env, eu, await tocarBotao(env, botao, eu, parceiro, agora));
      return;
    }

    let texto = ev.message.text?.trim() ?? "";
    const audio = ev.message.attachments.find((a) => a.type === "audio");
    if (audio) {
      if (!audio.url) throw new Error("áudio sem link");
      texto = `${texto} ${await transcrever(env, await baixarAudio(env, audio.url))}`.trim();
    }
    if (!texto) {
      await enviarTexto(env, eu, audio ? "Não consegui ouvir nada nesse áudio. Grava de novo?" : "Por enquanto só entendo texto e áudio.");
      return;
    }

    const lembretes = await visiveis(env, eu.id, agora);
    const entendido = await interpretar(env, await montarContexto(env, eu, parceiro, texto, lembretes, agora));
    const resposta = await executar(env, entendido, eu, parceiro, lembretes, agora);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO mensagens VALUES (?, 'pessoa', ?, ?)").bind(eu.id, texto, agora),
      env.DB.prepare("INSERT INTO mensagens VALUES (?, 'você', ?, ?)").bind(eu.id, resposta, agora + 1),
    ]);
    await enviarTexto(env, eu, resposta);
  } catch (e) {
    console.error("falha ao tratar mensagem:", e);
    await enviarTexto(env, eu, "Deu um erro aqui. Antes de mandar de novo, me peça a *lista* para ver se ficou anotado.");
  }
}

/** Cada um vê só o que pediu ou vai receber: assim dá para guardar surpresa. */
async function visiveis(env: Env, eu: string, agora: number): Promise<Lembrete[]> {
  const { results } = await env.DB.prepare(
    `SELECT * FROM lembretes WHERE (criador = ?1 OR para IN (?1, 'ambos'))
       AND (status = 'ativo' OR (status IN ('enviado', 'falhou') AND avisado_em > ?2))
     ORDER BY COALESCE(evento, avisado_em) LIMIT 100`,
  ).bind(eu, agora - 7 * 24 * HORA).all<Lembrete>();
  return results;
}

async function montarContexto(env: Env, eu: Pessoa, parceiro: Pessoa, texto: string, lembretes: Lembrete[], agora: number): Promise<string> {
  const { results: historico } = await env.DB.prepare(
    "SELECT autor, texto FROM (SELECT * FROM mensagens WHERE pessoa = ? AND em > ? ORDER BY em DESC LIMIT 8) ORDER BY em",
  ).bind(eu.id, agora - 12 * HORA).all<{ autor: string; texto: string }>();
  const diaSemana = new Date(agora).toLocaleDateString("pt-BR", { weekday: "long", timeZone: env.FUSO });
  return [
    `Agora: ${paraLocal(agora, env.FUSO)} (${diaSemana})`,
    `Quem escreve: ${eu.nome}. Parceiro(a): ${parceiro.nome}.`,
    `Lembretes:\n${JSON.stringify(lembretes.map((l) => ({
      id: l.id, texto: l.texto, para: l.para === "ambos" ? "ambos" : l.para === eu.id ? "eu" : "parceiro",
      ...(l.status === "ativo"
        ? { quando: paraLocal(l.evento!, env.FUSO), repete: escreverRepeticao(l.repeticao, JSON.parse(l.dias)) || "não" }
        : { falta: "concluir" }),
      ...(l.avisado_em && { ja_avisado_em: paraLocal(l.avisado_em, env.FUSO) }),
    })))}`,
    `Conversa recente:\n${JSON.stringify(historico)}`,
    `Mensagem nova:\n${texto}`,
  ].join("\n\n");
}

async function executar(env: Env, r: Entendido, eu: Pessoa, parceiro: Pessoa, lembretes: Lembrete[], agora: number): Promise<string> {
  const partes: string[] = [];
  for (const a of r.acoes) {
    if (a.tipo === "listar") {
      partes.push(listar(env, lembretes, eu, parceiro, agora));
      continue;
    }
    if (a.tipo === "recado") {
      // Entra na fila como lembrete para agora: sai no próximo minuto, com as mesmas novas tentativas.
      await inserir(env, {
        texto: a.texto, criador: eu.id, para: parceiro.id, inicio: paraLocal(agora, env.FUSO),
        repeticao: "nenhuma", dias: [], avisos: [], evento: agora, proximo: agora,
      });
      partes.push(`📨 Avisando ${parceiro.nome} agora: *${a.texto}*`);
      continue;
    }
    if (a.tipo === "criar") {
      const dias = a.repeticao === "semanal" ? [...new Set(a.dias)].filter((d) => d >= 0 && d <= 6) : [];
      const evento = proximaVez(a.quando, a.repeticao, dias, agora, env.FUSO);
      if (evento === null) {
        partes.push(`⚠️ Não anotei "${a.texto}": esse horário já passou ou não entendi. Para quando é?`);
        continue;
      }
      const pedidos = [...new Set(a.avisos)].filter((m) => m >= 0);
      const avisos = pedidos.length ? pedidos : env.AVISOS.split(",").map(Number);
      await inserir(env, {
        texto: a.texto, criador: eu.id, para: a.para === "ambos" ? "ambos" : a.para === "eu" ? eu.id : parceiro.id,
        inicio: a.quando, repeticao: a.repeticao, dias, avisos, evento, proximo: proximoAviso(evento, avisos, agora) ?? evento,
      });
      partes.push([
        `✅ Anotado: *${a.texto}*`,
        `📅 ${escreverData(evento, env.FUSO, agora)}`,
        a.repeticao !== "nenhuma" && `🔁 ${escreverRepeticao(a.repeticao, dias)}`,
        a.para === "parceiro" && `👤 Vou avisar ${parceiro.nome}`,
        a.para === "ambos" && "👥 Vou avisar vocês dois",
      ].filter(Boolean).join("\n"));
      continue;
    }

    const l = lembretes.find((x) => x.id === a.id);
    if (!l) {
      partes.push("Não achei esse lembrete. Peça a *lista* para ver todos.");
    } else if (a.tipo === "cancelar") {
      await env.DB.prepare("UPDATE lembretes SET status = 'cancelado', evento = NULL, proximo = NULL WHERE id = ?").bind(l.id).run();
      partes.push(`🗑️ Cancelado: *${l.texto}*`);
    } else if (a.tipo === "concluir") {
      partes.push(await concluir(env, l, eu, parceiro, agora));
    } else {
      const evento = proximaVez(a.quando, l.repeticao, JSON.parse(l.dias), agora, env.FUSO);
      if (evento === null) {
        partes.push(`⚠️ Não mudei "${l.texto}": esse horário já passou ou não entendi.`);
        continue;
      }
      await agendar(env, l.id, a.quando, evento, JSON.parse(l.avisos), agora);
      partes.push(`🔄 Remarcado: *${l.texto}*\n📅 ${escreverData(evento, env.FUSO, agora)}`);
    }
  }
  if (r.resposta.trim()) partes.push(r.resposta.trim());
  return partes.join("\n\n") || "Não entendi. Pode dizer de outro jeito?";
}

interface Novo {
  texto: string; criador: string; para: string; inicio: string; repeticao: Repeticao;
  dias: number[]; avisos: number[]; evento: number; proximo: number;
}

const inserir = (env: Env, n: Novo) =>
  env.DB.prepare(
    "INSERT INTO lembretes (texto, criador, para, inicio, repeticao, dias, avisos, evento, proximo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(n.texto, n.criador, n.para, n.inicio, n.repeticao, JSON.stringify(n.dias), JSON.stringify(n.avisos), n.evento, n.proximo).run();

const agendar = (env: Env, id: number, inicio: string, evento: number, avisos: number[], agora: number) =>
  env.DB.prepare(
    `UPDATE lembretes SET inicio = ?, evento = ?, avisos = ?, proximo = ?, status = 'ativo',
       entregue = '[]', tentativas = 0, reservado_ate = 0 WHERE id = ?`,
  ).bind(inicio, evento, JSON.stringify(avisos), proximoAviso(evento, avisos, agora) ?? evento, id).run();

/** O que se repete e já começou a ser avisado: pula os avisos que faltam desta vez. */
async function pularVez(env: Env, l: Lembrete, agora: number): Promise<void> {
  const avisos = JSON.parse(l.avisos) as number[];
  if (l.evento === null || l.avisado_em === null || l.avisado_em < l.evento - Math.max(...avisos) * MINUTO) return;
  const evento = proximaVez(l.inicio, l.repeticao, JSON.parse(l.dias), Math.max(l.evento, agora), env.FUSO);
  if (evento !== null) await agendar(env, l.id, l.inicio, evento, avisos, agora);
}

function listar(env: Env, lembretes: Lembrete[], eu: Pessoa, parceiro: Pessoa, agora: number): string {
  const linha = (l: Lembrete) => {
    if (l.status === "falhou") return `⚠️ ${l.texto} (não consegui avisar)`;
    if (l.status === "enviado") return `⬜ ${l.texto} (já avisei, falta concluir)`;
    const repete = escreverRepeticao(l.repeticao, JSON.parse(l.dias));
    return `• ${l.texto}: ${escreverData(l.evento!, env.FUSO, agora)}${repete && `, ${repete}`}`;
  };
  const grupos = [{ id: eu.id, nome: eu.nome }, { id: parceiro.id, nome: parceiro.nome }, { id: "ambos", nome: "Nós dois" }];
  const blocos = grupos.flatMap((g) => {
    const dele = lembretes.filter((l) => l.para === g.id);
    return dele.length ? [`📋 *${g.nome}*\n${dele.map(linha).join("\n")}`] : [];
  });
  return blocos.join("\n\n") || "Nenhum lembrete por enquanto. 🎉";
}

async function concluir(env: Env, l: Lembrete, eu: Pessoa, parceiro: Pessoa, agora: number): Promise<string> {
  // O que se repete continua valendo: "feito" é só desta vez.
  if (l.repeticao === "nenhuma") {
    await env.DB.prepare("UPDATE lembretes SET status = 'feito', evento = NULL, proximo = NULL WHERE id = ?").bind(l.id).run();
  } else {
    await pularVez(env, l, agora);
  }
  if ((l.criador === parceiro.id || l.para === "ambos") && janelaAberta(parceiro, agora)) {
    await enviarTexto(env, parceiro, `✅ ${eu.nome} fez: *${l.texto}*`).catch((e) => console.warn("não avisou quem pediu:", e));
  }
  return `👏 Feito: *${l.texto}*`;
}

// ── Botões do aviso ────────────────────────────────────────────────────────

const botoes = (id: number): Botao[] => [
  { titulo: "Feito", valor: `feito:${id}` },
  { titulo: "Daqui 1 hora", valor: `hora:${id}` },
  { titulo: "Amanhã", valor: `amanha:${id}` },
];

async function tocarBotao(env: Env, valor: string, eu: Pessoa, parceiro: Pessoa, agora: number): Promise<string> {
  // Sem id (modelo enviado a quem nunca escreveu) chega só o título: vale o último aviso.
  const [acao, id] = valor.includes(":") ? valor.split(":") : [botoes(0).find((b) => b.titulo === valor)?.valor.split(":")[0]];
  const l = id
    ? await env.DB.prepare("SELECT * FROM lembretes WHERE id = ? AND para IN (?, 'ambos')").bind(Number(id), eu.id).first<Lembrete>()
    : await env.DB.prepare("SELECT * FROM lembretes WHERE para IN (?, 'ambos') AND avisado_em IS NOT NULL ORDER BY avisado_em DESC LIMIT 1").bind(eu.id).first<Lembrete>();
  if (!l || !acao) return "Não achei esse lembrete. Peça a *lista* para ver todos.";
  if (acao === "feito") return concluir(env, l, eu, parceiro, agora);

  const inicio = acao === "hora"
    ? paraLocal(agora + HORA, env.FUSO)
    : somarDias(paraLocal(agora, env.FUSO), 1).slice(0, 10) + l.inicio.slice(10);
  const evento = proximaVez(inicio, "nenhuma", [], agora, env.FUSO)!;
  const avisos: number[] = acao === "hora" ? [0] : JSON.parse(l.avisos);
  // Adiar algo que se repete cria um aviso avulso e não mexe nas próximas vezes.
  if (l.repeticao === "nenhuma") {
    await agendar(env, l.id, inicio, evento, avisos, agora);
  } else {
    await pularVez(env, l, agora);
    await inserir(env, {
      texto: l.texto, criador: l.criador, para: l.para, inicio, repeticao: "nenhuma", dias: [], avisos,
      evento, proximo: proximoAviso(evento, avisos, agora) ?? evento,
    });
  }
  return `👍 Ficou para ${escreverData(evento, env.FUSO, agora)}: *${l.texto}*`;
}

// ── Relógio: roda a cada minuto ────────────────────────────────────────────

export async function avisar(env: Env, agora: number): Promise<void> {
  const { results } = await env.DB.prepare(
    "SELECT * FROM lembretes WHERE status = 'ativo' AND proximo <= ? ORDER BY proximo LIMIT 15",
  ).bind(agora).all<Lembrete>();
  if (!results.length) return;
  const pessoas = await carregarPessoas(env);

  await Promise.all(results.map(async (l) => {
    const reserva = await env.DB.prepare(
      `UPDATE lembretes SET reservado_ate = ?1, tentativas = tentativas + 1
       WHERE id = ?2 AND status = 'ativo' AND proximo = ?3 AND reservado_ate <= ?4`,
    ).bind(agora + 50_000, l.id, l.proximo, agora).run();
    if (!reserva.meta.changes) return;

    const avisos = JSON.parse(l.avisos) as number[];
    const recado = !avisos.length;
    const criador = pessoas.find((p) => p.id === l.criador)!;
    const entregue = JSON.parse(l.entregue) as string[];
    const destinos = pessoas.filter((p) => (l.para === "ambos" || l.para === p.id) && !entregue.includes(p.id));
    const semAviso: string[] = [];
    await Promise.all(destinos.map(async (p) => {
      const pedido = l.para === p.id && criador.id !== p.id ? ` (pedido de ${criador.nome})` : "";
      try {
        if (recado) await enviarAviso(env, p, "📨 *Recado*", `${criador.nome} mandou dizer: ${l.texto}`, [], agora);
        else await enviarAviso(env, p, "⏰ *Lembrete*", `${l.texto}${pedido}\n${quantoFalta(l.evento!, agora, env.FUSO)}`, botoes(l.id), agora);
        entregue.push(p.id);
      } catch (e) {
        console.error(`lembrete ${l.id}, tentativa ${l.tentativas + 1}:`, e);
        semAviso.push(p.nome);
      }
    }));
    if (semAviso.length && l.tentativas + 1 < MAX_TENTATIVAS) {
      // Tenta de novo no próximo minuto, só com quem faltou.
      await env.DB.prepare("UPDATE lembretes SET entregue = ? WHERE id = ? AND proximo = ?").bind(JSON.stringify(entregue), l.id, l.proximo).run();
      return;
    }

    // Próximo aviso deste compromisso; se acabaram, a próxima vez (quando se repete).
    let evento: number | null = l.evento!;
    let proximo = proximoAviso(evento, avisos, agora);
    if (proximo === null) {
      evento = proximaVez(l.inicio, l.repeticao, JSON.parse(l.dias), Math.max(evento, agora), env.FUSO);
      proximo = evento && (proximoAviso(evento, avisos, agora) ?? evento);
    }
    const status = proximo !== null ? "ativo" : semAviso.length ? "falhou" : recado ? "feito" : "enviado";
    await env.DB.prepare(
      `UPDATE lembretes SET status = ?, evento = ?, proximo = ?, avisado_em = ?, entregue = '[]', tentativas = 0, reservado_ate = 0
       WHERE id = ? AND status = 'ativo' AND proximo = ?`,
    ).bind(status, evento, proximo, agora, l.id, l.proximo).run();
    if (semAviso.length && !semAviso.includes(criador.nome) && janelaAberta(criador, agora)) {
      await enviarTexto(env, criador, `⚠️ Não consegui avisar ${semAviso.join(" e ")}: *${l.texto}*`).catch(() => {});
    }
  }));
}

function quantoFalta(evento: number, agora: number, fuso: string): string {
  const minutos = Math.round((evento - agora) / MINUTO);
  if (Math.abs(minutos) <= 1) return "🕒 É agora!";
  if (minutos > 90 || minutos < 0) return `🕒 ${escreverData(evento, fuso, agora)}`;
  return `🕒 Faltam ${minutos} minutos (às ${paraLocal(evento, fuso).slice(11)})`;
}

async function limpar(env: Env, agora: number): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM eventos WHERE em < ?").bind(agora - 7 * 24 * HORA),
    env.DB.prepare("DELETE FROM mensagens WHERE em < ?").bind(agora - 24 * HORA),
  ]);
}

export default {
  async fetch(req, env, ctx) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/whatsapp") return new Response("ok");
    const corpo = await req.text();
    if (!(await assinaturaValida(env, corpo, req.headers.get("X-Zernio-Signature")))) return new Response("assinatura inválida", { status: 401 });

    const ev = JSON.parse(corpo) as Evento;
    const interessa = ev.event === "message.received" && !ev.test && ev.message.platform === "whatsapp"
      && ev.message.direction === "incoming" && !ev.metadata?.standby && ev.account.id === env.ZERNIO_ACCOUNT_ID;
    if (!interessa) return new Response("ignorado");

    // O Zernio reenvia o mesmo evento se achar que falhou: trata uma vez só.
    const novo = await env.DB.prepare("INSERT OR IGNORE INTO eventos VALUES (?, ?)").bind(ev.id, Date.now()).run();
    if (novo.meta.changes) ctx.waitUntil(receber(env, ev));
    return new Response("ok");
  },

  async scheduled(evento, env) {
    await avisar(env, Date.now());
    if (new Date(evento.scheduledTime).getUTCMinutes() === 0) await limpar(env, Date.now());
  },
} satisfies ExportedHandler<Env>;
