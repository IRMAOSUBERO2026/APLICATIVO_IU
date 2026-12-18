import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edit, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { carregarPaginasEPI } from "@/lib/carregarPaginasEPI";
import { formatarDataEntregaEPI } from "@/lib/dataEntregaEPI";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Props {
  funcionario: { id: string; nome: string };
  refreshKey: number;
  onClose: () => void;
  onEdit: (entrega: any) => void;
  onDelete: (entrega: any) => void;
}

export default function FichaEPIItensDialog({ funcionario, refreshKey, onClose, onEdit, onDelete }: Props) {
  const [pagina, setPagina] = useState(0);
  const { data: entregas = [], isLoading, error, refetch } = useQuery({
    queryKey: ["ficha-epi-itens", funcionario.id, refreshKey],
    queryFn: () => carregarPaginasEPI<any>((inicio, fim) => supabase.from("entregas_epi")
      .select("*, funcionarios(nome, empresa_id), produtos(descricao, ca_numero, categoria), obras(nome, codigo)")
      .eq("funcionario_id", funcionario.id)
      .order("data_entrega", { ascending: false }).order("id", { ascending: false }).range(inicio, fim)),
  });
  const ultimaPagina = Math.max(0, Math.ceil(entregas.length / 25) - 1);
  const atual = Math.min(pagina, ultimaPagina);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[96vw] max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Ficha de EPI — {funcionario.nome}</DialogTitle>
          <DialogDescription>Consulte e corrija todas as entregas deste funcionário, inclusive antigas e devolvidas. Itens confirmados precisam de nova confirmação após a edição.</DialogDescription>
        </DialogHeader>
        {isLoading ? <p role="status">Carregando todas as entregas...</p> : error ? (
          <div role="alert" className="space-y-2 text-destructive">
            <p>Não foi possível carregar a ficha completa. Tente novamente.</p>
            <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{entregas.length} entrega(s) na ficha · Mais recentes primeiro</p>
            <div className="min-h-0 overflow-y-auto space-y-3 pr-1">
              {entregas.length === 0 && <p>Nenhuma entrega registrada para este funcionário.</p>}
              {entregas.slice(atual * 25, (atual + 1) * 25).map((entrega) => (
                <div key={entrega.id} className="rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center gap-3" data-testid="ficha-epi-item">
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="font-semibold break-words">{entrega.produtos?.descricao || entrega.observacoes || "EPI sem descrição"}</p>
                    <p className="text-sm">{formatarDataEntregaEPI(entrega.data_entrega)} · Quantidade: {entrega.quantidade} · CA: {entrega.ca_numero || entrega.produtos?.ca_numero || "—"}</p>
                    <p className="text-xs text-muted-foreground break-words">{entrega.obras?.nome || "Depósito Central"} · Status: {entrega.status || "ativo"} · {entrega.motivo || "Sem motivo informado"}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => onEdit(entrega)}><Edit className="h-4 w-4 mr-1" />Editar</Button>
                    <Button variant="outline" size="sm" className="text-destructive" onClick={() => onDelete(entrega)}><Trash2 className="h-4 w-4 mr-1" />Excluir</Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
              <Button variant="outline" size="sm" disabled={atual === 0} onClick={() => setPagina(atual - 1)}>Anterior</Button>
              <span className="text-sm">Página {atual + 1} de {ultimaPagina + 1}</span>
              <Button variant="outline" size="sm" disabled={atual === ultimaPagina} onClick={() => setPagina(atual + 1)}>Próxima</Button>
              <Button variant="outline" size="sm" disabled={atual === ultimaPagina} onClick={() => setPagina(ultimaPagina)}>Mais antigas</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}