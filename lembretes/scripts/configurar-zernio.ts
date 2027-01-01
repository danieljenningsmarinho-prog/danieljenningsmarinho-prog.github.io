// Cria no Zernio o modelo de mensagem (a Meta aprova) e o aviso de mensagem recebida.
// Uso: ZERNIO_API_KEY=... ZERNIO_ACCOUNT_ID=... ZERNIO_WEBHOOK_SECRET=... node scripts/configurar-zernio.ts https://SEU-WORKER.workers.dev
const { ZERNIO_API_KEY, ZERNIO_ACCOUNT_ID, ZERNIO_WEBHOOK_SECRET } = process.env;
const endereco = process.argv[2];
if (!ZERNIO_API_KEY || !ZERNIO_ACCOUNT_ID || !ZERNIO_WEBHOOK_SECRET || !endereco) throw new Error("faltam variáveis ou o endereço do Worker");

async function zernio(caminho: string, corpo?: object): Promise<any> {
  const r = await fetch(`https://zernio.com/api/v1${caminho}`, {
    method: corpo ? "POST" : "GET",
    headers: { Authorization: `Bearer ${ZERNIO_API_KEY}`, "Content-Type": "application/json" },
    body: corpo && JSON.stringify(corpo),
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`${caminho}: ${r.status} ${texto.slice(0, 500)}`);
  return JSON.parse(texto);
}

const url = `${endereco.replace(/\/$/, "")}/whatsapp`;
const { webhooks } = await zernio("/webhooks/settings");
if (webhooks.some((w: { url: string }) => w.url === url)) console.log("webhook já existia");
else {
  await zernio("/webhooks/settings", { name: "Lembretes", url, secret: ZERNIO_WEBHOOK_SECRET, events: ["message.received"] });
  console.log("webhook criado");
}

const { templates = [] } = await zernio(`/whatsapp/templates?accountId=${ZERNIO_ACCOUNT_ID}`);
const modelo = templates.find((t: { name: string }) => t.name === "lembrete_pessoal");
if (modelo) console.log("modelo já existia:", modelo.status);
else {
  await zernio("/whatsapp/templates", {
    accountId: ZERNIO_ACCOUNT_ID,
    name: "lembrete_pessoal",
    category: "UTILITY",
    language: "pt_BR",
    components: [
      {
        type: "body",
        text: "Oi, {{1}}! Passando com o lembrete que foi pedido: {{2}} Toque em um dos botões abaixo para responder.",
        example: { body_text: [["Maria", "Buscar o bolo 🕒 Faltam 30 minutos (às 18:00)"]] },
      },
      // Mesmos títulos dos botões em src/index.ts
      { type: "buttons", buttons: ["Feito", "Daqui 1 hora", "Amanhã"].map((text) => ({ type: "quick_reply", text })) },
    ],
  });
  console.log("modelo enviado para aprovação da Meta");
}
export {};
