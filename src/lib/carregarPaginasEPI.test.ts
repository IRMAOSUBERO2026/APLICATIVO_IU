import { describe, expect, it } from "vitest";
import { carregarPaginasEPI } from "./carregarPaginasEPI";

describe("acesso às entregas antigas", () => {
  it("carrega registros além das 500 entregas recentes mesmo com limite menor do serviço", async () => {
    const registros = Array.from({ length: 1205 }, (_, id) => ({ id }));
    const resultado = await carregarPaginasEPI(async (inicio, fim) => ({
      data: registros.slice(inicio, Math.min(fim + 1, inicio + 200)), error: null,
    }));
    expect(resultado).toEqual(registros);
    expect(resultado.at(-1)?.id).toBe(1204);
  });
  it("não apresenta uma ficha incompleta como sucesso quando uma página falha", async () => {
    await expect(carregarPaginasEPI(async (inicio) => inicio === 0
      ? { data: [{ id: 1 }], error: null }
      : { data: null, error: new Error("Falha de leitura") },
    )).rejects.toThrow("Falha de leitura");
  });
});