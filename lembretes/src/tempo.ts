import type { Repeticao } from "./tipos.ts";

const FORMATO_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** ms UTC -> "AAAA-MM-DDTHH:MM" no fuso. */
export function paraLocal(ms: number, fuso: string): string {
  return new Date(ms).toLocaleString("sv-SE", { timeZone: fuso }).slice(0, 16).replace(" ", "T");
}

/** "AAAA-MM-DDTHH:MM" no fuso -> ms UTC. Devolve NaN se a data não existir. */
export function paraUtc(local: string, fuso: string): number {
  if (!FORMATO_LOCAL.test(local)) return NaN;
  const alvo = Date.parse(`${local}:00Z`);
  // Date.parse aceita 31/02 em alguns motores e vira 03/03: confere a volta.
  if (Number.isNaN(alvo) || new Date(alvo).toISOString().slice(0, 16) !== local) return NaN;
  let ms = alvo;
  for (let i = 0; i < 2; i++) ms += alvo - Date.parse(`${paraLocal(ms, fuso)}:00Z`);
  return ms;
}

export function somarDias(local: string, n: number): string {
  return new Date(Date.parse(`${local}:00Z`) + n * 86_400_000).toISOString().slice(0, 16);
}

/** Primeira ocorrência depois de `agora`, ou null se já passou e não se repete. */
export function proximaVez(inicio: string, repeticao: Repeticao, dias: number[], agora: number, fuso: string): number | null {
  const comeco = paraUtc(inicio, fuso);
  if (Number.isNaN(comeco)) return null;
  if (repeticao === "nenhuma") return comeco > agora ? comeco : null;

  if (repeticao === "semanal") {
    if (!dias.length) return null;
    const hora = inicio.slice(10);
    let local = comeco > agora ? inicio : paraLocal(agora, fuso).slice(0, 10) + hora;
    for (let i = 0; i <= 7; i++, local = somarDias(local, 1)) {
      const ms = paraUtc(local, fuso);
      if (ms > agora && dias.includes(new Date(`${local}:00Z`).getUTCDay())) return ms;
    }
    return null;
  }

  const [ano, mes, dia] = inicio.slice(0, 10).split("-").map(Number);
  const passo = repeticao === "mensal" ? 1 : 12;
  for (let m = mes - 1; ; m += passo) {
    // Dia 31 em mês curto cai no último dia do mês.
    const ultimo = new Date(Date.UTC(ano, m + 1, 0)).getUTCDate();
    const data = new Date(Date.UTC(ano, m, Math.min(dia, ultimo))).toISOString().slice(0, 10);
    const ms = paraUtc(data + inicio.slice(10), fuso);
    if (ms > agora) return ms;
  }
}

/** Próximo aviso deste compromisso, ou null se todos já passaram. */
export function proximoAviso(evento: number, avisos: number[], agora: number): number | null {
  const faltam = avisos.map((m) => evento - m * 60_000).filter((ms) => ms > agora);
  return faltam.length ? Math.min(...faltam) : null;
}

export function escreverData(ms: number, fuso: string, agora: number): string {
  const local = paraLocal(ms, fuso);
  const hoje = paraLocal(agora, fuso);
  const [ano, mes, dia] = local.slice(0, 10).split("-");
  const hora = local.slice(11);
  const numeros = `${dia}/${mes}${ano === hoje.slice(0, 4) ? "" : `/${ano}`}`;
  if (local.slice(0, 10) === hoje.slice(0, 10)) return `hoje (${numeros}) às ${hora}`;
  if (local.slice(0, 10) === somarDias(hoje, 1).slice(0, 10)) return `amanhã (${numeros}) às ${hora}`;
  return `${DIAS[new Date(`${local}:00Z`).getUTCDay()]} (${numeros}) às ${hora}`;
}

export function escreverRepeticao(repeticao: Repeticao, dias: number[]): string {
  if (repeticao === "mensal") return "todo mês";
  if (repeticao === "anual") return "todo ano";
  if (repeticao !== "semanal") return "";
  if (dias.length === 7) return "todo dia";
  return `toda semana: ${[...dias].sort().map((d) => DIAS[d]).join(", ")}`;
}
