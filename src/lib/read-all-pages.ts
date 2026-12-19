/** Continue even after a short page: the service may impose a lower row cap. */
export async function readAllPages<T>(
  readPage: (from: number, to: number) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const result = await readPage(rows.length, rows.length + 999);
    if (result.error) throw new Error(result.error.message);
    const page = result.data ?? [];
    if (page.length === 0) return rows;
    rows.push(...page);
  }
}