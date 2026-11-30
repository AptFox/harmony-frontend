import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/dialog';
import { ScheduleTableDialog } from './scheduleTableDialog';
import { useSchedule, useUser } from '@/contexts';
import { createHoursInDayArray } from '@/lib/availabilityUtils';
import { ScheduleSlot } from '@/types/ScheduleTypes';

jest.mock('@/contexts', () => ({
  useUser: jest.fn(),
  useSchedule: jest.fn(),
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

type SetupOptions = {
  existingSlots?: ScheduleSlot[];
  twelveHourClock?: boolean;
  isLoading?: boolean;
  overwriteResponse?: string[] | void;
};

/** Renders the dialog with mocked user and schedule contexts and returns the mocks. */
function setupDialog({
  existingSlots = [],
  twelveHourClock = true,
  isLoading = false,
  overwriteResponse = undefined,
}: SetupOptions = {}) {
  const overwriteSchedule = jest.fn().mockResolvedValue(overwriteResponse);
  const deleteSchedule = jest.fn().mockResolvedValue(undefined);
  const setDialogOpen = jest.fn();

  mockUseUser.mockReturnValue({ user: { twelveHourClock } });
  mockUseSchedule.mockReturnValue({
    availability: { weeklyAvailabilitySlots: existingSlots, timeOffs: [] },
    isLoading,
    overwriteSchedule,
    deleteSchedule,
  });

  render(
    <Dialog open>
      <ScheduleTableDialog
        hoursInDay={hoursInDay}
        setDialogOpen={setDialogOpen}
      />
    </Dialog>
  );

  return { overwriteSchedule, deleteSchedule, setDialogOpen };
}

/** Returns the label of the selected hour in the named wheel. */
function getSelectedHourLabel(wheelName: 'From' | 'Until'): string | null {
  const listbox = screen.getByRole('listbox', { name: wheelName });
  return within(listbox).getByRole('option', { selected: true }).textContent;
}

/** Presses a key on the named wheel. */
function pressKey(wheelName: 'From' | 'Until', key: string) {
  fireEvent.keyDown(screen.getByRole('listbox', { name: wheelName }), { key });
}

/** Presses a button by its accessible name. */
function clickButton(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** Selects the given days and presses Add. */
function addSlotForDays(dayNames: string[]) {
  dayNames.forEach((dayName) => clickButton(dayName));
  clickButton(/add/i);
}

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ScheduleTableDialog', () => {
  describe('initial state', () => {
    it('defaults the hours to 6p - 10p', () => {
      setupDialog();
      expect(getSelectedHourLabel('From')).toBe('6p');
      expect(getSelectedHourLabel('Until')).toBe('10p');
    });

    it('disables Add until a day is selected', () => {
      setupDialog();
      expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();

      clickButton('Monday');
      expect(screen.getByRole('button', { name: /add/i })).toBeEnabled();
    });

    it('disables Add again when the only selected day is unselected', () => {
      setupDialog();
      clickButton('Monday');
      clickButton('Monday');
      expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();
    });

    it('disables Save until the schedule changes', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    });

    it('shows the empty state when there is no schedule', () => {
      setupDialog();
      expect(screen.getByText('No Schedule set')).toBeInTheDocument();
    });

    it('shows hours in 24 hour format when the user prefers it', () => {
      setupDialog({
        existingSlots: [mondayEveningSlot],
        twelveHourClock: false,
      });
      expect(getSelectedHourLabel('From')).toBe('18h');
      expect(screen.getByText('18h - 22h')).toBeInTheDocument();
    });
  });

  describe('while loading', () => {
    it('disables the days, hours and Add button', () => {
      setupDialog({ isLoading: true });

      expect(screen.getByRole('button', { name: 'Monday' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Every day' })).toBeDisabled();
      expect(screen.getByRole('listbox', { name: 'From' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    });
  });

  describe('adding slots', () => {
    it('adds one slot per selected day with the selected hours', () => {
      setupDialog();
      addSlotForDays(['Monday', 'Wednesday']);

      expect(
        screen.getByRole('button', { name: 'Remove Mon 6p - 10p' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Remove Wed 6p - 10p' })
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
    });

    it('adds a slot for every day with the Every day preset', () => {
      setupDialog();
      clickButton('Every day');
      clickButton(/add/i);

      expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(
        7
      );
    });

    it('clears the selected days but keeps the hours after adding', () => {
      setupDialog();
      pressKey('From', 'ArrowDown');
      addSlotForDays(['Monday']);

      expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();
      expect(getSelectedHourLabel('From')).toBe('7p');
      expect(getSelectedHourLabel('Until')).toBe('10p');
    });

    it('pushes Until forward when From moves past it', () => {
      setupDialog();
      pressKey('From', 'End');

      expect(getSelectedHourLabel('From')).toBe('11p');
      expect(getSelectedHourLabel('Until')).toBe('12a');
    });

    it('lists slots Monday first regardless of the order they were added', () => {
      setupDialog();
      addSlotForDays(['Sunday']);
      addSlotForDays(['Monday']);

      const removeButtons = screen.getAllByRole('button', { name: /^Remove / });
      expect(removeButtons[0]).toHaveAccessibleName('Remove Mon 6p - 10p');
      expect(removeButtons[1]).toHaveAccessibleName('Remove Sun 6p - 10p');
    });
  });

  describe('duplicates', () => {
    it('rejects a slot that is already in the schedule', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      addSlotForDays(['Monday']);

      expect(toast.error).toHaveBeenCalledWith(
        'Duplicate(s) detected. Mon, (6p - 10p) already in schedule.'
      );
      expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(
        1
      );
      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    });

    it('rejects a slot that was just added in this dialog', () => {
      setupDialog();
      addSlotForDays(['Monday']);
      addSlotForDays(['Monday']);

      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(
        1
      );
    });

    it('adds the new days and only rejects the duplicate ones', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      addSlotForDays(['Monday', 'Tuesday']);

      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('button', { name: 'Remove Tue 6p - 10p' })
      ).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(
        2
      );
    });

    it('allows the same day with different hours', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      pressKey('From', 'ArrowDown');
      addSlotForDays(['Monday']);

      expect(toast.error).not.toHaveBeenCalled();
      expect(
        screen.getByRole('button', { name: 'Remove Mon 7p - 10p' })
      ).toBeInTheDocument();
    });
  });

  describe('removing slots', () => {
    it('disables Save again when a newly added slot is removed', () => {
      setupDialog();
      addSlotForDays(['Monday']);
      clickButton('Remove Mon 6p - 10p');

      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
      expect(screen.getByText('No Schedule set')).toBeInTheDocument();
    });

    it('enables Save when an existing slot is removed', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      clickButton('Remove Mon 6p - 10p');
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
    });
  });

  describe('saving', () => {
    it('sends the new schedule and closes the dialog', async () => {
      const { overwriteSchedule, setDialogOpen } = setupDialog();
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
      expect(overwriteSchedule).toHaveBeenCalledWith([
        expect.objectContaining({
          dayOfWeek: 'Mon',
          startTime: '18:00:00',
          endTime: '22:00:00',
          timeZoneId,
        }),
      ]);
    });

    it('sends midnight starts and end of day as 00:00:00 and 23:59:59', async () => {
      const { overwriteSchedule } = setupDialog();
      pressKey('From', 'Home');
      pressKey('Until', 'End');
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() => expect(overwriteSchedule).toHaveBeenCalled());
      expect(overwriteSchedule).toHaveBeenCalledWith([
        expect.objectContaining({ startTime: '00:00:00', endTime: '23:59:59' }),
      ]);
    });

    it('deletes the schedule when every slot was removed', async () => {
      const { overwriteSchedule, deleteSchedule } = setupDialog({
        existingSlots: [mondayEveningSlot],
      });
      clickButton('Remove Mon 6p - 10p');
      clickButton(/save/i);

      await waitFor(() => expect(deleteSchedule).toHaveBeenCalled());
      expect(overwriteSchedule).not.toHaveBeenCalled();
    });

    it('shows the API error and keeps the dialog open when saving is rejected', async () => {
      const { setDialogOpen } = setupDialog({
        overwriteResponse: ['Slots overlap'],
      });
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith('Slots overlap')
      );
      expect(setDialogOpen).not.toHaveBeenCalled();
    });

    it('shows a generic error and keeps the dialog open when saving throws', async () => {
      const { overwriteSchedule, setDialogOpen } = setupDialog();
      overwriteSchedule.mockRejectedValue(new Error('network'));
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith('Schedule update failed')
      );
      expect(setDialogOpen).not.toHaveBeenCalled();
    });
  });

  describe('cancelling', () => {
    it('resets the slots, days and hours', () => {
      setupDialog();
      pressKey('From', 'ArrowDown');
      addSlotForDays(['Monday']);
      clickButton('Tuesday');
      clickButton('Cancel');

      expect(screen.getByText('No Schedule set')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tuesday' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(getSelectedHourLabel('From')).toBe('6p');
      expect(getSelectedHourLabel('Until')).toBe('10p');
    });
  });
});
