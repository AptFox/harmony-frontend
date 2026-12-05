'use client';

import { LogOut, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAuth, useOrganization } from '@/contexts';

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
        <SheetHeader>
          <SheetTitle>Harmony</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="organization-select">Organization</Label>
          <Select
            disabled={hasOneOrganization}
            value={selectedOrg?.id}
            onValueChange={selectOrg}
          >
            <SelectTrigger id="organization-select" className="w-full">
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
        <Button className="w-full" onClick={logout}>
          <LogOut />
          Logout
        </Button>
      </SheetContent>
    </Sheet>
  );
}
