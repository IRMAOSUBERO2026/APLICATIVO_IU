export interface EntregaEstoque {
  produto_id: string;
  quantidade: number;
  obra_id: string | null;
}

export interface AjusteEstoque {
  produto_id: string;
  tipo: "entrada" | "saida";
  quantidade: number;
  obra_id: string | null;
  observacoes: string;
}

/**
 * Calcula somente a diferença de estoque necessária após corrigir uma entrega.
 * Alterações de data, funcionário ou motivo não movimentam o estoque.
 */
export function calcularAjustesEdicaoEntrega(
  anterior: EntregaEstoque,
  atual: EntregaEstoque,
  observacoes: string,
): AjusteEstoque[] {
  if (anterior.quantidade <= 0 || atual.quantidade <= 0) {
    throw new Error("As quantidades da entrega devem ser maiores que zero.");
  }

  const ajustes: Omit<AjusteEstoque, "observacoes">[] = [];

  if (anterior.produto_id === atual.produto_id) {
    const diferenca = atual.quantidade - anterior.quantidade;
    if (diferenca > 0) {
      ajustes.push({
        produto_id: atual.produto_id,
        tipo: "saida",
        quantidade: diferenca,
        obra_id: atual.obra_id,
      });
    } else if (diferenca < 0) {
      ajustes.push({
        produto_id: anterior.produto_id,
        tipo: "entrada",
        quantidade: Math.abs(diferenca),
        obra_id: anterior.obra_id,
      });
    }
  } else {
    ajustes.push(
      {
        produto_id: anterior.produto_id,
        tipo: "entrada",
        quantidade: anterior.quantidade,
        obra_id: anterior.obra_id,
      },
      {
        produto_id: atual.produto_id,
        tipo: "saida",
        quantidade: atual.quantidade,
        obra_id: atual.obra_id,
      },
    );
  }

  return ajustes.map((ajuste) => ({ ...ajuste, observacoes }));
}
