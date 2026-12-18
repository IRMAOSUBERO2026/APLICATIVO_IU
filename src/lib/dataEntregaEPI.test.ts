import { describe, expect, it } from "vitest";
import { dataEntregaISO, formatarDataEntregaEPI } from "./dataEntregaEPI";

describe("data da entrega de EPI", () => {
  it("preserva a data gravada sem voltar um dia pelo fuso horário", () => {
    expect(dataEntregaISO("2024-05-10")).toBe("2024-05-10");
    expect(formatarDataEntregaEPI("2024-05-10")).toBe("10/05/2024");
  });

  it("preserva o dia em registros antigos gravados com horário", () => {
    expect(dataEntregaISO("2024-05-10T15:00:00.000Z")).toBe("2024-05-10");
    expect(formatarDataEntregaEPI("2024-05-10T15:00:00.000Z")).toBe("10/05/2024");
  });

  it("não inventa uma data quando o valor está vazio ou inválido", () => {
    expect(dataEntregaISO(null)).toBe("");
    expect(formatarDataEntregaEPI("data inválida")).toBe("—");
  });
});
