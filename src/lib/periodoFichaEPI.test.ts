import { describe, expect, it } from "vitest";
import { textoPeriodoFichaEPI, validarPeriodoFichaEPI } from "./periodoFichaEPI";

describe("período da ficha individual de EPI", () => {
  it("aceita o trimestre solicitado e identifica ambas as datas", () => {
    expect(textoPeriodoFichaEPI({ inicio: "2026-01-01", fim: "2026-03-30" })).toBe("Período: 01/01/2026 a 30/03/2026");
  });
  it("aceita um único dia", () => {
    expect(() => validarPeriodoFichaEPI({ inicio: "2026-01-01", fim: "2026-01-01" })).not.toThrow();
  });
  it("rejeita período invertido", () => {
    expect(() => validarPeriodoFichaEPI({ inicio: "2026-03-30", fim: "2026-01-01" })).toThrow("data final");
  });
  it("rejeita datas inexistentes ou incompletas", () => {
    for (const inicio of ["2026-02-30", "", "01/01/2026"]) {
      expect(() => validarPeriodoFichaEPI({ inicio, fim: "2026-03-30" })).toThrow("válidas");
    }
  });
  it("mantém o histórico completo quando não há filtro", () => {
    expect(textoPeriodoFichaEPI()).toBe("Histórico completo de entregas");
  });
});