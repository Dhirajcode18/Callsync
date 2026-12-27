export function platformHost(host:string|null){
  const configured=process.env.PLATFORM_ADMIN_HOST?.trim().toLowerCase();
  const expected=configured || (process.env.NODE_ENV==="development" ? "platform.localhost:3000" : "");
  return Boolean(expected && host?.toLowerCase()===expected);
}

