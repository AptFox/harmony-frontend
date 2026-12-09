/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { mocked } from 'jest-mock';
import { useUser } from '@/contexts/UserContext';
import {
  OrganizationContextProvider,
  useOrganization,
} from '@/contexts/OrganizationContext';

jest.mock('@/contexts/UserContext');
const useUserMock = mocked(useUser, { shallow: true });

const firstOrg = {
  id: 'org-1',
  name: 'First',
  acronym: 'FO',
  timeZoneId: 'America/New_York',
};
const secondOrg = {
  id: 'org-2',
  name: 'Second',
  acronym: 'SO',
  timeZoneId: 'America/Chicago',
};

/** Wraps the hook under test in the organization provider. */
function wrapper({ children }: { children: ReactNode }) {
  return <OrganizationContextProvider>{children}</OrganizationContextProvider>;
}

describe('OrganizationContext', () => {
  beforeEach(() => {
    useUserMock.mockReturnValue({
      user: { organizations: [firstOrg, secondOrg] },
    } as any);
  });

  it("selects the user's first organization by default", () => {
    const { result } = renderHook(() => useOrganization(), { wrapper });

    expect(result.current.selectedOrg).toEqual(firstOrg);
  });

  it('selects the organization the user chooses', () => {
    const { result } = renderHook(() => useOrganization(), { wrapper });

    act(() => result.current.selectOrg(secondOrg.id));

    expect(result.current.selectedOrg).toEqual(secondOrg);
  });

  it('has no selection while the user is loading', () => {
    useUserMock.mockReturnValue({ user: undefined } as any);

    const { result } = renderHook(() => useOrganization(), { wrapper });

    expect(result.current.organizations).toEqual([]);
    expect(result.current.selectedOrg).toBeUndefined();
  });
});
