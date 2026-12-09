import { useAuth } from '@/contexts';
import { swrConfig, swrFetcher } from '@/lib/api';
import {
  PlayerEligibility,
  TeamEligibilityContextType,
} from '@/types/OrganizationTypes';
import useSWR from 'swr';

export function useTeamEligibility(
  teamId: string | undefined
): TeamEligibilityContextType {
  const { accessToken } = useAuth();
  const teamEligibilityUrl = `/api/teams/${teamId}/eligibility`;
  const TEAM_ELIGIBILITY_SWR_KEY =
    teamId && accessToken ? teamEligibilityUrl : null;

  const { data, error, isLoading } = useSWR<PlayerEligibility[]>(
    TEAM_ELIGIBILITY_SWR_KEY,
    () => swrFetcher(teamEligibilityUrl, accessToken),
    swrConfig
  );

  return {
    teamEligibility: data,
    isLoading,
    isError: error,
  };
}
