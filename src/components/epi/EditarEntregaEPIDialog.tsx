import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, Edit, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { calcularAjustesEdicaoEntrega, entregaMovimentaEstoque } from "@/lib/entregaEPIEstoque";
import { dataEntregaISO } from "@/lib/dataEntregaEPI";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const MOTIVOS = [
  "Primeira Entrega",
  "ADMISSÃO / ENTRADA",
  "REPOSIÇÃO POR USO",
  "REPOSIÇÃO POR DESGASTE",
  "TROCA POR VENCIMENTO CA",
  "TROCA POR DANIFICADO",
  "EXTRAVIO / PERDA",
  "Substituição",
  "Desgaste",
  "Perda",
  "Dano",
];

interface Props {
  entrega: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  produtos: any[];
  obras: any[];
  funcionarios: any[];
  onDone: () => void;
}

const formInicial = {
  funcionario_id: "",
  produto_id: "",
  obra_id: "central",
  quantidade: "1",
  data_entrega: format(new Date(), "yyyy-MM-dd"),
  motivo: "Primeira Entrega",
};

export function EditarEntregaEPIDialog({ entrega, open, onOpenChange, produtos, obras, funcionarios, onDone }: Props) {
  const [form, setForm] = useState(formInicial);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!entrega || !open) return;
    setForm({
      funcionario_id: entrega.funcionario_id,
      produto_id: entrega.produto_id,
      obra_id: entrega.obra_id || "central",
      quantidade: String(entrega.quantidade),
      data_entrega: dataEntregaISO(entrega.data_entrega) || format(new Date(), "yyyy-MM-dd"),
      motivo: entrega.motivo || "Primeira Entrega",
    });
  }, [entrega, open]);

  const produtoAtual = produtos.find((p) => p.id === form.produto_id);
  const produtosOpcoes = useMemo(() => {
    if (!entrega?.produtos || produtos.some((p) => p.id === entrega.produto_id)) return produtos;
    return [{ ...entrega.produtos, id: entrega.produto_id, saldo: undefined }, ...produtos];
  }, [entrega, produtos]);
  const motivosOpcoes = form.motivo && !MOTIVOS.includes(form.motivo) ? [form.motivo, ...MOTIVOS] : MOTIVOS;
  const obraAtualExiste = form.obra_id === "central" || obras.some((o) => o.id === form.obra_id);
  const tinhaConfirmacao = entrega && (entrega.confirmacao_tipo || "pendente") !== "pendente";
  const movimentaEstoque = entregaMovimentaEstoque(entrega || {});

  const salvar = async () => {
    if (!entrega) return;
    const quantidade = Number(form.quantidade);
    if (!form.funcionario_id || !form.produto_id || !form.data_entrega || !Number.isFinite(quantidade) || quantidade <= 0) {
      toast({ title: "Preencha funcionário, EPI, data e uma quantidade maior que zero", variant: "destructive" });
      return;
    }
    if (!produtoAtual?.ca_numero) {
      toast({ title: "CA obrigatório", description: "Cadastre o CA do EPI selecionado antes de salvar.", variant: "destructive" });
      return;
    }

    const quantidadeAnterior = Number(entrega.quantidade);
    const mesmoProduto = entrega.produto_id === form.produto_id;
    const saldoDisponivel = produtoAtual.saldo === undefined
      ? undefined
      : Number(produtoAtual.saldo) + (mesmoProduto ? quantidadeAnterior : 0);
    if (movimentaEstoque && saldoDisponivel !== undefined && quantidade > saldoDisponivel) {
      toast({
        title: "Estoque insuficiente",
        description: `Há ${saldoDisponivel} unidade(s) disponível(is) para esta correção.`,
        variant: "destructive",
      });
      return;
    }

    const funcionario = funcionarios.find((f) => f.id === form.funcionario_id);
    const obraId = form.obra_id === "central" ? null : form.obra_id;
    const ajustes = calcularAjustesEdicaoEntrega(
      { produto_id: entrega.produto_id, quantidade: quantidadeAnterior, obra_id: entrega.obra_id || null, observacoes: entrega.observacoes },
      { produto_id: form.produto_id, quantidade, obra_id: obraId },
      `Correção de entrega EPI: ${entrega.funcionarios?.nome || funcionario?.nome || "funcionário"}`,
    );

    setSalvando(true);
    try {
      const { error } = await supabase
        .from("entregas_epi")
        .update({
          funcionario_id: form.funcionario_id,
          produto_id: form.produto_id,
          obra_id: obraId,
          empresa_id: funcionario?.empresa_id || entrega.empresa_id,
          quantidade,
          ca_numero: produtoAtual.ca_numero,
          motivo: form.motivo,
          data_entrega: form.data_entrega,
          confirmacao_tipo: "pendente",
          confirmacao_em: null,
          confirmacao_url: null,
        })
        .eq("id", entrega.id)
        .select("id")
        .single();
      if (error) throw error;

      if (ajustes.length > 0) {
        const { error: movError } = await supabase.from("movimentacoes_estoque").insert(ajustes);
        if (movError) {
          toast({
            title: "Entrega alterada, mas o estoque não foi ajustado",
            description: "Não repita a edição. Faça a conferência no módulo Estoque.",
            variant: "destructive",
          });
          onOpenChange(false);
          onDone();
          return;
        }
      }

      toast({
        title: "Entrega corrigida com sucesso!",
        description: tinhaConfirmacao
          ? "O item voltou para pendente e precisa de nova confirmação."
          : movimentaEstoque
            ? "Os dados e o estoque foram atualizados."
            : "Os dados foram atualizados sem alterar o estoque.",
      });
      onOpenChange(false);
      onDone();
    } catch (err: any) {
      toast({ title: "Erro ao editar entrega", description: err.message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-black uppercase tracking-tight">
            <Edit className="text-amber-500" size={22} /> Editar entrega de EPI
          </DialogTitle>
          <DialogDescription>{movimentaEstoque ? "Corrija os dados lançados por engano. O estoque será ajustado automaticamente." : "Corrija os dados desta importação antiga. O estoque não será alterado."}</DialogDescription>
        </DialogHeader>

        {tinhaConfirmacao && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertTriangle className="mt-0.5 shrink-0" size={18} />
            <p><strong>Este item já foi confirmado.</strong> Ao salvar, a confirmação será reiniciada e deverá ser refeita.</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="edit-epi-funcionario">Funcionário</Label>
            <Select value={form.funcionario_id} onValueChange={(value) => setForm({ ...form, funcionario_id: value })}>
              <SelectTrigger id="edit-epi-funcionario"><SelectValue placeholder="Selecione o funcionário" /></SelectTrigger>
              <SelectContent>
                {funcionarios.map((f) => (
                  <SelectItem key={f.id} value={f.id}>{f.nome}{f.status && f.status !== "ativo" ? ` (${f.status})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="edit-epi-produto">EPI entregue</Label>
            <Select value={form.produto_id} onValueChange={(value) => setForm({ ...form, produto_id: value })}>
              <SelectTrigger id="edit-epi-produto"><SelectValue placeholder="Selecione o EPI" /></SelectTrigger>
              <SelectContent>
                {produtosOpcoes.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.descricao} · {p.ca_numero ? `CA ${p.ca_numero}` : "sem CA"}{p.saldo !== undefined ? ` · saldo ${p.saldo}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-epi-data">Data da entrega</Label>
            <Input id="edit-epi-data" type="date" value={form.data_entrega} onChange={(e) => setForm({ ...form, data_entrega: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-epi-quantidade">Quantidade</Label>
            <Input id="edit-epi-quantidade" type="number" min="1" step="1" value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-epi-obra">Obra</Label>
            <Select value={form.obra_id} onValueChange={(value) => setForm({ ...form, obra_id: value })}>
              <SelectTrigger id="edit-epi-obra"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="central">Depósito Central (Sede)</SelectItem>
                {!obraAtualExiste && entrega?.obras && (
                  <SelectItem value={form.obra_id}>{entrega.obras.codigo} - {entrega.obras.nome}</SelectItem>
                )}
                {obras.map((o) => <SelectItem key={o.id} value={o.id}>{o.codigo} - {o.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-epi-motivo">Motivo</Label>
            <Select value={form.motivo} onValueChange={(value) => setForm({ ...form, motivo: value })}>
              <SelectTrigger id="edit-epi-motivo"><SelectValue /></SelectTrigger>
              <SelectContent>
                {motivosOpcoes.map((motivo) => <SelectItem key={motivo} value={motivo}>{motivo}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {produtoAtual && (
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <Package size={15} /> CA registrado: <strong>{produtoAtual.ca_numero || "não informado"}</strong>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button onClick={salvar} disabled={salvando} className="bg-amber-500 text-white hover:bg-amber-600">
            {salvando ? "Salvando..." : "Salvar correção"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
