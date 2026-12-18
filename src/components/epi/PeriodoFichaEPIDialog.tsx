import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PeriodoFichaEPI } from "@/lib/periodoFichaEPI";

export default function PeriodoFichaEPIDialog({ nome, busy, onClose, onGenerate }: {
  nome: string; busy: boolean; onClose: () => void;
  onGenerate: (periodo?: PeriodoFichaEPI) => Promise<void>;
}) {
  const [inicio, setInicio] = useState<Date>();
  const [fim, setFim] = useState<Date>();
  const [calendario, setCalendario] = useState<string | null>(null);
  const incompleto = (!!inicio !== !!fim);
  const invertido = !!inicio && !!fim && inicio > fim;
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Gerar ficha de EPI por período</DialogTitle></DialogHeader>
      <p className="text-sm font-medium">{nome}</p>
      <p className="text-sm text-muted-foreground">Escolha as datas das entregas. Sem datas, o PDF inclui o histórico completo. A data de geração não será impressa.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {([{ key: "inicio", label: "Data inicial", value: inicio, set: setInicio }, { key: "fim", label: "Data final", value: fim, set: setFim }]).map(campo => <div key={campo.key} className="space-y-1">
          <span className="text-sm font-medium">{campo.label}</span>
          <Popover open={calendario === campo.key} onOpenChange={open => setCalendario(open ? campo.key : null)}>
            <PopoverTrigger asChild><Button variant="outline" disabled={busy} aria-label={campo.label} className="w-full justify-start font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />{campo.value ? format(campo.value, "dd/MM/yyyy") : "Selecionar data"}
            </Button></PopoverTrigger>
            <PopoverContent className="z-[60] w-auto p-0 pointer-events-auto" align="start">
              <Calendar mode="single" locale={ptBR} selected={campo.value} onSelect={date => { campo.set(date); setCalendario(null); }} initialFocus captionLayout="dropdown-buttons" fromYear={2000} toYear={2100} labels={{ labelMonthDropdown: () => "Mês", labelYearDropdown: () => "Ano" }} classNames={{ caption_label: "hidden", vhidden: "sr-only", caption_dropdowns: "flex gap-2 mx-8", dropdown: "rounded border bg-background text-foreground text-sm px-1 py-1" }} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
        </div>)}
      </div>
      {incompleto && <p role="alert" className="text-sm text-destructive">Selecione as duas datas para filtrar o período.</p>}
      {invertido && <p role="alert" className="text-sm text-destructive">A data final deve ser igual ou posterior à data inicial.</p>}
      <Button variant="ghost" disabled={busy || (!inicio && !fim)} onClick={() => { setInicio(undefined); setFim(undefined); }}>Usar histórico completo</Button>
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button disabled={busy || incompleto || invertido} onClick={() => onGenerate(inicio && fim ? { inicio: format(inicio, "yyyy-MM-dd"), fim: format(fim, "yyyy-MM-dd") } : undefined)}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Gerar PDF
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}