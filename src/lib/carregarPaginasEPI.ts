/** Continua mesmo quando o serviço retorna menos linhas que o tamanho solicitado. */
export async function carregarPaginasEPI<T>(
  buscar: (inicio: number, fim: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  tamanho = 500,
): Promise<T[]> {
  const linhas: T[] = [];
  while (true) {
    const { data, error } = await buscar(linhas.length, linhas.length + tamanho - 1);
    if (error) throw error;
    if (!data?.length) return linhas;
    linhas.push(...data);
  }
}