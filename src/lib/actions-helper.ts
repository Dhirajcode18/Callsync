export type ActionResult<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };

export async function runSafeAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { success: true, data, error: null };
  } catch (err) {
    return {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
