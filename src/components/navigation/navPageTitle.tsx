'use client';

import { usePathname } from 'next/navigation';
import { findAppPage } from '@/components/navigation/appPages';

/** Heading in the nav bar naming the current page; renders nothing on pages without a label. */
export default function NavPageTitle() {
  const pathname = usePathname();
  const currentPage = findAppPage(pathname);

  if (!currentPage) return null;

  return (
    <h1 className="truncate text-xl font-semibold">{currentPage.label}</h1>
  );
}
