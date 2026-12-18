export function isAdminLogin(login: string | null | undefined): boolean {
  if (!login) return false;
  const allowed = (process.env.ADMIN_GITHUB_LOGINS ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(login.toLowerCase());
}
