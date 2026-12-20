'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAuth, useOrganization } from '@/contexts';
import { cn } from '@/lib/utils';
import { appPages } from '@/components/navigation/appPages';
import HarmonyMascot from '@/components/branding/harmonyMascot';
import HarmonyTagline from '@/components/branding/harmonyTagline';
import HowToUseDialog from '@/components/navigation/howToUseDialog';
import ReportBugDialog from '@/components/errors/reportBugDialog';

/** Drawer link to a page that closes the drawer on click and is highlighted while that page is open. */
function DrawerLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: ReactNode;
  label: string;
}) {
  const pathname = usePathname();
  const isCurrentPage = pathname === href;

  return (
    <SheetClose asChild>
      <Button
        asChild
        variant="ghost"
        className={cn(
          'h-10 w-full justify-start border border-transparent text-xl font-semibold [&_svg]:size-5',
          isCurrentPage && 'border-primary/50 bg-primary/10'
        )}
      >
        <Link href={href} aria-current={isCurrentPage ? 'page' : undefined}>
          {icon}
          {label}
        </Link>
      </Button>
    </SheetClose>
  );
}

/** Hamburger button that opens the right-side navigation drawer. */
export default function NavDrawer() {
  const { logout } = useAuth();
  const { organizations, selectedOrg, selectOrg } = useOrganization();
  const hasOneOrganization = organizations.length <= 1;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Open menu"
          className="size-11 [&_svg]:size-6"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex flex-col bg-secondary">
        <SheetHeader className="items-center space-y-0 sm:text-center">
          <HarmonyMascot width={50} height={50} />
          <SheetTitle className="text-lg font-bold">Harmony</SheetTitle>
          <HarmonyTagline className="mt-0" />
        </SheetHeader>
        <div className="flex flex-row items-center justify-between gap-2">
          <div className="flex flex-row items-center gap-2">
            <Label htmlFor="organization-select" className="shrink-0">
              Org:
            </Label>
            <Select
              disabled={hasOneOrganization}
              value={selectedOrg?.id}
              onValueChange={selectOrg}
            >
              <SelectTrigger id="organization-select" className="w-fit gap-2">
                <SelectValue placeholder="Org" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.acronym}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <Button className="h-9 w-28 shrink-0" onClick={logout}>
            <LogOut />
            Logout
          </Button>
        </div>
        <Separator />
        <nav className="flex flex-col gap-1">
          {appPages.map(({ href, label, icon: Icon }) => (
            <DrawerLink key={href} href={href} icon={<Icon />} label={label} />
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <p className="text-center text-xs text-muted-foreground">
            Org data updates hourly
          </p>
          <Separator />
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
            <HowToUseDialog />
            <Separator className="sm:h-8 sm:w-px" />
            <ReportBugDialog />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
