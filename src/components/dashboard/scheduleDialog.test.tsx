import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Dialog } from '@/components/ui/dialog';
import ScheduleDialog from './scheduleDialog';
import { getScheduleButtonLabel } from './scheduleTable';
import { useSchedule, useUser } from '@/contexts';
import { createHoursInDayArray } from '@/lib/availabilityUtils';
import { ScheduleSlot } from '@/types/ScheduleTypes';

jest.mock('@/contexts', () => ({
  useUser: jest.fn(),
  useSchedule: jest.fn(),
  useOrganization: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: { error: jest.fn(), info: jest.fn() },
}));

const mockUseUser = useUser as jest.Mock;
const mockUseSchedule = useSchedule as jest.Mock;
const hoursInDay = createHoursInDayArray();
const timeZoneId = Intl.DateTimeFormat().resolvedOptions().timeZone;

const mondayEveningSlot: ScheduleSlot = {
  id: 'slot-1',
  userId: 'user-1',
  dayOfWeek: 'Mon',
  startTime: '18:00:00',
  endTime: '22:00:00',
  timeZoneId,
};

/** Renders an open schedule dialog with mocked contexts and returns the confirm and close mocks. */
function renderDialog(
  existingSlots: ScheduleSlot[],
  needsConfirmation: boolean
) {
  const confirmSchedule = jest.fn().mockResolvedValue(undefined);
  const setDialogOpen = jest.fn();
  mockUseUser.mockReturnValue({ user: { twelveHourClock: true } });
  mockUseSchedule.mockReturnValue({
    availability: { weeklyAvailabilitySlots: existingSlots, timeOffs: [] },
    isLoading: false,
    confirmSchedule,
    overwriteSchedule: jest.fn(),
    deleteSchedule: jest.fn(),
  });

  render(
    <Dialog open>
      <ScheduleDialog
        hoursInDay={hoursInDay}
        needsConfirmation={needsConfirmation}
        dialogOpen
        setDialogOpen={setDialogOpen}
      />
    </Dialog>
  );
  return { confirmSchedule, setDialogOpen };
}

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollTo = jest.fn();
});

describe('ScheduleDialog', () => {
  it('opens on the preview when the schedule needs confirming', () => {
    renderDialog([mondayEveningSlot], true);

    expect(
      screen.getByRole('dialog', { name: 'Confirm schedule' })
    ).toBeInTheDocument();
  });

  it('opens straight on the editor when the schedule is already confirmed', () => {
    renderDialog([mondayEveningSlot], false);

    expect(
      screen.getByRole('dialog', { name: 'Update schedule' })
    ).toBeInTheDocument();
  });

  it('opens straight on the editor when there is no schedule', () => {
    renderDialog([], false);

    expect(
      screen.getByRole('dialog', { name: 'Update schedule' })
    ).toBeInTheDocument();
  });

  it('switches from the preview to the editor on Update', () => {
    renderDialog([mondayEveningSlot], true);

    fireEvent.click(screen.getByRole('button', { name: 'Update' }));

    expect(
      screen.getByRole('dialog', { name: 'Update schedule' })
    ).toBeInTheDocument();
  });

  it('confirms the schedule and closes on Confirm', async () => {
    const { confirmSchedule, setDialogOpen } = renderDialog(
      [mondayEveningSlot],
      true
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
    expect(confirmSchedule).toHaveBeenCalledTimes(1);
  });
});

describe('getScheduleButtonLabel', () => {
  it('says Add without a schedule', () => {
    expect(getScheduleButtonLabel(false, false)).toBe('Add');
  });

  it('says Confirm when the schedule is not confirmed this week', () => {
    expect(getScheduleButtonLabel(true, false)).toBe('Confirm');
  });

  it('says Update once the schedule is confirmed this week', () => {
    expect(getScheduleButtonLabel(true, true)).toBe('Update');
  });
});
