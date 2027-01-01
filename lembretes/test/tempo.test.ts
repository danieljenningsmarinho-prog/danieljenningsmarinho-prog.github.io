import assert from "node:assert/strict";
import { test } from "node:test";
import { escreverData, paraLocal, paraUtc, proximaVez } from "../src/tempo.ts";

const SP = "America/Sao_Paulo";
const t = (local: string) => paraUtc(local, SP);
const prox = (inicio: string, rep: any, dias: number[], agora: string) => {
  const r = proximaVez(inicio, rep, dias, t(agora), SP);
  return r === null ? null : paraLocal(r, SP);
};

test("converte fuso ida e volta", () => {
  assert.equal(t("2027-01-05T18:00"), Date.parse("2027-01-05T21:00:00Z"));
  assert.equal(paraLocal(t("2027-01-05T00:30"), SP), "2027-01-05T00:30");
  assert.equal(paraLocal(paraUtc("2027-03-28T12:00", "Europe/Lisbon"), "Europe/Lisbon"), "2027-03-28T12:00");
  assert.ok(Number.isNaN(t("2027-02-31T10:00")));
  assert.ok(Number.isNaN(t("amanhã")));
});

test("próxima vez", () => {
  assert.equal(prox("2027-01-05T18:00", "nenhuma", [], "2027-01-05T17:59"), "2027-01-05T18:00");
  assert.equal(prox("2027-01-05T18:00", "nenhuma", [], "2027-01-05T18:00"), null);
  // 05/01/2027 é terça
  assert.equal(prox("2027-01-05T08:00", "semanal", [2, 4], "2027-01-05T08:00"), "2027-01-07T08:00");
  assert.equal(prox("2027-01-05T08:00", "semanal", [2], "2027-01-05T08:00"), "2027-01-12T08:00");
  assert.equal(prox("2027-01-05T08:00", "semanal", [1, 2, 3, 4, 5], "2027-01-08T09:00"), "2027-01-11T08:00");
  // Claude errou o dia de início: corrige para o primeiro dia válido
  assert.equal(prox("2027-01-05T08:00", "semanal", [5], "2027-01-04T10:00"), "2027-01-08T08:00");
  assert.equal(prox("2027-01-31T09:00", "mensal", [], "2027-01-31T09:00"), "2027-02-28T09:00");
  assert.equal(prox("2027-01-31T09:00", "mensal", [], "2027-02-28T09:00"), "2027-03-31T09:00");
  assert.equal(prox("2024-02-29T09:00", "anual", [], "2027-01-01T00:00"), "2027-02-28T09:00");
  assert.equal(prox("2027-01-05T08:00", "semanal", [], "2027-01-01T00:00"), null);
});

test("escreve a data", () => {
  const agora = t("2027-01-05T23:30");
  assert.equal(escreverData(t("2027-01-05T23:45"), SP, agora), "hoje (05/01) às 23:45");
  assert.equal(escreverData(t("2027-01-06T08:00"), SP, agora), "amanhã (06/01) às 08:00");
  assert.equal(escreverData(t("2027-01-08T08:00"), SP, agora), "sexta (08/01) às 08:00");
  assert.equal(escreverData(t("2028-01-08T08:00"), SP, agora), "sábado (08/01/2028) às 08:00");
});
