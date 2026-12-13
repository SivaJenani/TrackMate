export type AdminReport = {
  accounts: number;
  signedIn: number;
  active: number;
  views: number;
  matched: number;
  users: { id: string; email: string | null; created_at: string; last_sign_in_at: string | null; active: boolean }[];
  daily: { day: string; views: number; browsers: number }[];
  pages: { path: string; views: number }[];
};

export function reportFilters(search: { page?: string | string[]; q?: string | string[] }) {
  const page = typeof search.page === 'string' && /^[1-9]\d{0,5}$/.test(search.page) ? Math.min(100000, Number(search.page)) : 1;
  return { page, q: typeof search.q === 'string' ? search.q.trim().slice(0, 150) : '' };
}
