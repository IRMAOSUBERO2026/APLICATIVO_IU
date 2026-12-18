const INICIO_DATA_ISO = /^\d{4}-\d{2}-\d{2}/;

/** Mantém o dia gravado no banco sem aplicar o fuso horário do navegador. */
export function dataEntregaISO(valor: string | null | undefined): string {
  return valor?.match(INICIO_DATA_ISO)?.[0] || "";
}

export function formatarDataEntregaEPI(valor: string | null | undefined): string {
  const data = dataEntregaISO(valor);
  if (!data) return "—";
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}
