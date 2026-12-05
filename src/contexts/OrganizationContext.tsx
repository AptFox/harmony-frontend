'use client';

import { createContext, ReactNode, useContext, useState } from 'react';
import { useUser } from '@/contexts/UserContext';
import { OrganizationContextType } from '@/types/OrganizationTypes';

/** Shares the user's selected organization across pages, defaulting to their first organization. */
export const OrganizationContextProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { user } = useUser();
  const [chosenOrgId, setChosenOrgId] = useState<string | undefined>();
  const organizations = user?.organizations ?? [];
  const chosenOrg = organizations.find((org) => org.id === chosenOrgId);
  const selectedOrg = chosenOrg ?? organizations[0];

  return (
    <OrganizationContext.Provider
      value={{ organizations, selectedOrg, selectOrg: setChosenOrgId }}
    >
      {children}
    </OrganizationContext.Provider>
  );
};

export const OrganizationContext = createContext<
  OrganizationContextType | undefined
>(undefined);

export const useOrganization = () => {
  const context = useContext(OrganizationContext);
  if (!context)
    throw new Error(
      'useOrganization must be used within an OrganizationContextProvider'
    );
  return context;
};
