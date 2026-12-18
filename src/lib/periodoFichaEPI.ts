import { format, isValid, parseISO } from "date-fns";

export interface PeriodoFichaEPI { inicio: string; fim: string; }

export function validarPeriodoFichaEPI(periodo?: PeriodoFichaEPI): void {
  if (!periodo) return;
  for (const data of [periodo.inicio, periodo.fim]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !isValid(parseISO(data)) || format(parseISO(data), "yyyy-MM-dd") !== data) {
      throw new Error("Informe a data inicial e a data final válidas.");
    }
  }
  if (periodo.inicio > periodo.fim) throw new Error("A data final deve ser igual ou posterior à data inicial.");
}

export function textoPeriodoFichaEPI(periodo?: PeriodoFichaEPI): string {
  validarPeriodoFichaEPI(periodo);
  return periodo ? `Período: ${format(parseISO(periodo.inicio), "dd/MM/yyyy")} a ${format(parseISO(periodo.fim), "dd/MM/yyyy")}` : "Histórico completo de entregas";
}