// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { gerarFichaEPIPdf } from "./gerarFichaEPIPdf";

const estado = vi.hoisted(() => ({ erro: false, paginas: [] as any[], dados: [
  { id: "a", data_entrega: "2025-12-31", produto: { descricao: "FORA ANTES" } },
  { id: "b", data_entrega: "2026-01-01", produto: { descricao: "LUVA INICIO" } },
  { id: "c", data_entrega: "2026-03-30", produto: { descricao: "LUVA FIM" } },
  { id: "d", data_entrega: "2026-03-31", produto: { descricao: "FORA DEPOIS" } },
] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (tabela: string) => {
  let inicio = "", fim = "";
  const q = {
    select: () => q, eq: () => q, order: () => q,
    gte: (_: string, valor: string) => { inicio = valor; return q; },
    lte: (_: string, valor: string) => { fim = valor; return q; },
    single: async () => ({ data: tabela === "funcionarios" ? { id: "func-teste", nome: "COLABORADOR TESTE", cpf: "", cargo: "Armador" } : { razao_social: "EMPRESA TESTE" } }),
    range: async (offset: number, limite: number) => {
      estado.paginas.push({ inicio, fim, offset, limite });
      return { data: estado.dados.filter(e => (!inicio || e.data_entrega >= inicio) && (!fim || e.data_entrega <= fim)).slice(offset, offset + 1), error: estado.erro ? new Error("Falha de leitura") : null };
    },
  };
  return q;
} } }));
vi.mock("@/lib/assinaturaImagem", () => ({ carregarAssinaturaFuncionario: async () => ({ assinaturaDataUrl: null, origem: "carimbo" }) }));

afterEach(() => { vi.unstubAllGlobals(); estado.erro = false; estado.paginas = []; });
describe("exportação de entregas por período", () => {
  it("inclui as duas datas-limite, exclui itens externos e pagina até o fim", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false }));
    const blob = await gerarFichaEPIPdf("func-teste", "empresa-teste", { modo: "branco", periodo: { inicio: "2026-01-01", fim: "2026-03-30" } });
    const pdf = Buffer.from(await blob.arrayBuffer()).toString("latin1");
    expect(pdf).toContain("LUVA INICIO");
    expect(pdf).toContain("LUVA FIM");
    expect(pdf).not.toContain("FORA ANTES");
    expect(pdf).not.toContain("FORA DEPOIS");
    expect(estado.paginas.map(p => p.offset)).toEqual([0, 1, 2]);
  });
  it("não imprime datas de geração em nenhum modo de PDF", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false }));
    for (const modo of ["branco", "auto", "assinado"] as const) {
      const blob = await gerarFichaEPIPdf("func-teste", "empresa-teste", { modo });
      const pdf = Buffer.from(await blob.arrayBuffer()).toString("latin1");
      expect(pdf).not.toContain("Emitido em");
      expect(pdf).not.toContain("Impresso em");
      expect(pdf).not.toContain(" de December de ");
    }
  });
  it("informa quando não existem entregas no período", async () => {
    await expect(gerarFichaEPIPdf("func-teste", "empresa-teste", { periodo: { inicio: "2027-01-01", fim: "2027-03-30" } })).rejects.toThrow("Nenhuma entrega");
  });
  it("não exporta uma ficha incompleta após falha de leitura", async () => {
    estado.erro = true;
    await expect(gerarFichaEPIPdf("func-teste", "empresa-teste")).rejects.toThrow("Falha de leitura");
  });
});