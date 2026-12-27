'use client';

import { usePathname } from 'next/navigation';
import { findAppPage } from '@/components/navigation/appPages';

/** Heading in the nav bar naming the current page with its drawer icon; renders nothing on pages without a label. */
export default function NavPageTitle() {
  const pathname = usePathname();
  const currentPage = findAppPage(pathname);

  if (!currentPage) return null;

  const PageIcon = currentPage.icon;

  return (
    <h1 className="flex min-w-0 items-center gap-2 text-xl font-semibold">
      <PageIcon aria-hidden="true" className="size-5 shrink-0" />
      <span className="truncate">{currentPage.label}</span>
    </h1>
  );
}
