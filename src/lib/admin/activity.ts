export const ANALYTICS_PREFERENCE = 'trackmate-analytics-v1';
export const BROWSER_KEY = 'trackmate-browser-v1';
export const ANALYTICS_CHANGE = 'trackmate-analytics-change';

const APP_PAGES = ['/dashboard', '/tasks', '/habits', '/goals', '/calendar', '/notifications', '/profile', '/settings'];
const PAGES = new Set(['/', '/auth/login', '/auth/signup', '/auth/forgot-password', ...APP_PAGES]);

export function activityPath(value: unknown): string | null {
  return typeof value === 'string' && PAGES.has(value) ? value : null;
}

export function signedInPage(path: string): boolean {
  return APP_PAGES.includes(path);
}
