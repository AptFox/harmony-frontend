import { CalendarDays, type LucideIcon, Users } from 'lucide-react';

export type AppPage = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** The logged-in pages, in the order they appear in the nav drawer. */
export const appPages: AppPage[] = [
  { href: '/my-schedule', label: 'My Schedule', icon: CalendarDays },
  { href: '/team', label: 'My Team', icon: Users },
];

/** Finds the logged-in page for a pathname, or undefined when it isn't one. */
export function findAppPage(pathname: string): AppPage | undefined {
  return appPages.find((page) => page.href === pathname);
}

/** The browser tab title for a logged-in page, e.g. "Harmony | My Schedule"; just "Harmony" when the path isn't one. */
export function getAppPageTabTitle(pathname: string): string {
  const page = findAppPage(pathname);
  return page ? `Harmony | ${page.label}` : 'Harmony';
}
