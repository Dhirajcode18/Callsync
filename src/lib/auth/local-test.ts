export function localTestEnabled(host: string | null) {
  if (process.env.NODE_ENV !== "development" || !process.env.LOCAL_TEST_PASSWORD || !process.env.DATABASE_URL) return false;
  const db = new URL(process.env.DATABASE_URL);
  return !!host && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)
    && db.hostname === "127.0.0.1" && db.pathname === "/business_os" && db.port === "55432";
}
