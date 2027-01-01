import type { Env, Pessoa } from "./tipos.ts";

const API = "https://zernio.com/api/v1";
// O WhatsApp só aceita texto livre até 24h depois da última mensagem da pessoa. Folga de 10 min.
const JANELA_MS = 24 * 3_600_000 - 600_000;

export interface Botao { titulo: string; valor: string }

class ErroZernio extends Error {
  status: number;
  constructor(status: number, corpo: string) {
    super(`Zernio respondeu ${status}: ${corpo.slice(0, 300)}`);
    this.status = status;
  }
}

async function postar(env: Env, caminho: string, corpo: object): Promise<void> {
  const r = await fetch(API + caminho, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.ZERNIO_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ accountId: env.ZERNIO_ACCOUNT_ID, ...corpo }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new ErroZernio(r.status, await r.text());
}

export async function assinaturaValida(env: Env, corpo: string, assinatura: string | null): Promise<boolean> {
  if (!env.ZERNIO_WEBHOOK_SECRET || !assinatura || !/^[0-9a-f]{64}$/i.test(assinatura)) return false;
  const chave = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.ZERNIO_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
  );
  return crypto.subtle.verify("HMAC", chave, Buffer.from(assinatura, "hex"), new TextEncoder().encode(corpo));
}

export const janelaAberta = (p: Pessoa, agora: number) => Boolean(p.conversa_id) && agora - p.ultima_msg < JANELA_MS;

/** Texto livre: só funciona com a janela de 24h aberta. */
export function enviarTexto(env: Env, p: Pessoa, texto: string, botoes?: Botao[]): Promise<void> {
  return postar(env, `/inbox/conversations/${p.conversa_id}/messages`, {
    message: texto,
    ...(botoes?.length && { buttons: botoes.map((b) => ({ type: "postback", title: b.titulo, payload: b.valor })) }),
  });
}

/** Aviso: texto livre se der, senão o modelo aprovado pela Meta. */
export async function enviarAviso(env: Env, p: Pessoa, titulo: string, texto: string, botoes: Botao[], agora: number): Promise<void> {
  if (janelaAberta(p, agora)) {
    try {
      return await enviarTexto(env, p, `${titulo}\n${texto}`, botoes);
    } catch (e) {
      // 4xx = recusado com certeza, tenta pelo modelo. Outro erro: nova tentativa no próximo minuto.
      if (!(e instanceof ErroZernio) || e.status >= 500) throw e;
      console.warn("texto livre recusado, usando modelo:", e.message);
    }
  }
  const umaLinha = texto.replace(/\s+/g, " ").trim(); // a Meta recusa quebra de linha em variável
  if (!p.conversa_id) {
    return postar(env, "/inbox/conversations", {
      participantId: p.telefone, templateName: env.TEMPLATE, templateLanguage: "pt_BR", templateParams: [p.nome, umaLinha],
    });
  }
  return postar(env, `/inbox/conversations/${p.conversa_id}/messages`, {
    template: {
      elements: [{
        name: env.TEMPLATE,
        language: "pt_BR",
        components: [
          { type: "body", parameters: [{ type: "text", text: p.nome }, { type: "text", text: umaLinha }] },
          ...botoes.map((b, i) => ({
            type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload: b.valor }],
          })),
        ],
      }],
    },
  });
}

export async function baixarAudio(env: Env, url: string): Promise<ArrayBuffer> {
  // A chave só pode ir para o próprio Zernio.
  if (new URL(url).origin !== new URL(API).origin) throw new Error("áudio fora do Zernio");
  const r = await fetch(url, { headers: { Authorization: `Bearer ${env.ZERNIO_API_KEY}` }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new ErroZernio(r.status, await r.text());
  return r.arrayBuffer();
}
