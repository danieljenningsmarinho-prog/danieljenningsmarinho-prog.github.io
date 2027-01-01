export interface Env {
  DB: D1Database;
  AI: Ai;
  NOME: string;
  FUSO: string;
  MODELO: string;
  TEMPLATE: string;
  AVISOS: string; // minutos antes, ex. "30,15,0"
  // Segredos: nunca ficam no repositório.
  PESSOAS: string; // [{"id":"a","nome":"...","telefone":"55..."},{"id":"b",...}]
  ZERNIO_API_KEY: string;
  ZERNIO_ACCOUNT_ID: string;
  ZERNIO_WEBHOOK_SECRET: string;
  ANTHROPIC_API_KEY: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  telefone: string;
  conversa_id: string | null;
  ultima_msg: number;
}

export type Repeticao = "nenhuma" | "semanal" | "mensal" | "anual";

export interface Lembrete {
  id: number;
  texto: string;
  criador: string;
  para: string;
  inicio: string;
  repeticao: Repeticao;
  dias: string;
  avisos: string;
  evento: number | null;
  proximo: number | null;
  status: "ativo" | "enviado" | "feito" | "cancelado" | "falhou";
  avisado_em: number | null;
  entregue: string;
  tentativas: number;
}
