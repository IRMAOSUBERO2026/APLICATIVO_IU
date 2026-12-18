import { describe, expect, it } from "vitest";
import { calcularAjustesEdicaoEntrega, entregaMovimentaEstoque, OBSERVACAO_IMPORTACAO_RETROATIVA_EPI } from "./entregaEPIEstoque";

const anterior = { produto_id: "luva", quantidade: 2, obra_id: "obra-a" };

describe("correção de entrega de EPI", () => {
  it("não movimenta estoque quando apenas os dados cadastrais mudam", () => {
    expect(calcularAjustesEdicaoEntrega(anterior, { ...anterior }, "Correção")).toEqual([]);
  });

  it("baixa somente a diferença quando a quantidade aumenta", () => {
    expect(calcularAjustesEdicaoEntrega(anterior, { ...anterior, quantidade: 5 }, "Correção")).toEqual([
      { produto_id: "luva", tipo: "saida", quantidade: 3, obra_id: "obra-a", observacoes: "Correção" },
    ]);
  });

  it("devolve somente a diferença quando a quantidade diminui", () => {
    expect(calcularAjustesEdicaoEntrega(anterior, { ...anterior, quantidade: 1 }, "Correção")).toEqual([
      { produto_id: "luva", tipo: "entrada", quantidade: 1, obra_id: "obra-a", observacoes: "Correção" },
    ]);
  });

  it("estorna o EPI anterior e baixa o novo quando o item é trocado", () => {
    expect(calcularAjustesEdicaoEntrega(anterior, { produto_id: "capacete", quantidade: 3, obra_id: "obra-b" }, "Correção")).toEqual([
      { produto_id: "luva", tipo: "entrada", quantidade: 2, obra_id: "obra-a", observacoes: "Correção" },
      { produto_id: "capacete", tipo: "saida", quantidade: 3, obra_id: "obra-b", observacoes: "Correção" },
    ]);
  });

  it("reconhece importações antigas que nunca baixaram estoque", () => {
    expect(entregaMovimentaEstoque({ observacoes: `${OBSERVACAO_IMPORTACAO_RETROATIVA_EPI} - FICHA RETROATIVA` })).toBe(false);
    expect(entregaMovimentaEstoque({ observacoes: "Entrega via sistema - Primeira Entrega" })).toBe(true);
    expect(entregaMovimentaEstoque({ observacoes: null })).toBe(true);
  });

  it("não cria entrada nem saída ao editar uma importação antiga", () => {
    const importada = { ...anterior, observacoes: `${OBSERVACAO_IMPORTACAO_RETROATIVA_EPI} - FICHA RETROATIVA` };
    expect(calcularAjustesEdicaoEntrega(importada, { ...anterior, quantidade: 1 }, "Correção")).toEqual([]);
    expect(calcularAjustesEdicaoEntrega(importada, { produto_id: "capacete", quantidade: 5, obra_id: "obra-b" }, "Correção")).toEqual([]);
  });
});
