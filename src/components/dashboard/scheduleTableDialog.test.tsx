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
import {
  createHoursInDayArray,
  sortedDaysOfWeek,
} from '@/lib/availabilityUtils';
import { ScheduleSlot, ScheduleSlotRequest } from '@/types/ScheduleTypes';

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

/** Returns the preview grid cell for a day ('Mon') and hour (0-24). */
function getPreviewCell(day: string, hour: number): HTMLElement {
  const rows = within(screen.getByRole('table')).getAllByRole('row');
  const hourRow = rows[hour + 1];
  return within(hourRow).getAllByRole('cell')[sortedDaysOfWeek.indexOf(day)];
}

/** Asserts whether the preview grid shows the day and hour as available. */
function expectPreviewAvailability(
  day: string,
  hour: number,
  isAvailable: boolean
) {
  expect(getPreviewCell(day, hour)).toHaveAttribute(
    'data-available',
    String(isAvailable)
  );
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
      expect(getPreviewCell('Mon', 18)).toHaveTextContent('18h');
    });

    it('previews the existing schedule', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      expectPreviewAvailability('Mon', 17, false);
      expectPreviewAvailability('Mon', 18, true);
      expectPreviewAvailability('Mon', 22, true);
      expectPreviewAvailability('Mon', 23, false);
      expectPreviewAvailability('Tue', 18, false);
    });

    it('disables Clear schedule when there is no schedule', () => {
      setupDialog();
      expect(
        screen.getByRole('button', { name: /clear schedule/i })
      ).toBeDisabled();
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
      expect(
        screen.getByRole('button', { name: /clear schedule/i })
      ).toBeDisabled();
    });
  });

  describe('adding slots', () => {
    it('adds one slot per selected day with the selected hours', () => {
      setupDialog();
      addSlotForDays(['Monday', 'Wednesday']);

      expectPreviewAvailability('Mon', 18, true);
      expectPreviewAvailability('Wed', 18, true);
      expectPreviewAvailability('Tue', 18, false);
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
    });

    it('adds a slot for every day with the Every day preset', () => {
      setupDialog();
      clickButton('Every day');
      clickButton(/add/i);

      sortedDaysOfWeek.forEach((day) =>
        expectPreviewAvailability(day, 18, true)
      );
    });

    it('previews a full day from midnight to end of day', () => {
      setupDialog();
      pressKey('From', 'Home');
      pressKey('Until', 'End');
      addSlotForDays(['Monday']);

      expectPreviewAvailability('Mon', 0, true);
      expectPreviewAvailability('Mon', 23, true);
      expectPreviewAvailability('Tue', 0, false);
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

    it('orders slots Monday first regardless of the order they were added', async () => {
      const { overwriteSchedule } = setupDialog();
      addSlotForDays(['Sunday']);
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() => expect(overwriteSchedule).toHaveBeenCalled());
      expect(overwriteSchedule).toHaveBeenCalledWith([
        expect.objectContaining({ dayOfWeek: 'Mon' }),
        expect.objectContaining({ dayOfWeek: 'Sun' }),
      ]);
    });
  });

  describe('duplicates', () => {
    it('rejects a slot that is already in the schedule', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      addSlotForDays(['Monday']);

      expect(toast.error).toHaveBeenCalledWith(
        'Duplicate(s) detected. Mon, (6p - 10p) already in schedule.'
      );
      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    });

    it('rejects a slot that was just added in this dialog', async () => {
      const { overwriteSchedule } = setupDialog();
      addSlotForDays(['Monday']);
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      expect(toast.error).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(overwriteSchedule).toHaveBeenCalled());
      expect(overwriteSchedule.mock.calls[0][0]).toHaveLength(1);
    });

    it('adds the new days and only rejects the duplicate ones', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      addSlotForDays(['Monday', 'Tuesday']);

      expect(toast.error).toHaveBeenCalledTimes(1);
      expectPreviewAvailability('Tue', 18, true);
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
    });

    it('allows the same day with different hours', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      pressKey('From', 'ArrowDown');
      addSlotForDays(['Monday']);

      expect(toast.error).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
    });
  });

  describe('clearing the schedule', () => {
    it('disables Save again when only newly added slots are cleared', () => {
      setupDialog();
      addSlotForDays(['Monday']);
      clickButton(/clear schedule/i);

      expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
      expect(screen.getByText('No Schedule set')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /clear schedule/i })
      ).toBeDisabled();
    });

    it('enables Save when an existing schedule is cleared', () => {
      setupDialog({ existingSlots: [mondayEveningSlot] });
      clickButton(/clear schedule/i);

      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled();
      expect(screen.getByText('No Schedule set')).toBeInTheDocument();
      expectPreviewAvailability('Mon', 18, false);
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

    it('sends a slot for every day of the Weekdays preset', async () => {
      const { overwriteSchedule } = setupDialog();
      clickButton('Weekdays');
      clickButton(/add/i);
      clickButton(/save/i);

      await waitFor(() => expect(overwriteSchedule).toHaveBeenCalled());
      const sentDays = overwriteSchedule.mock.calls[0][0].map(
        (slot: ScheduleSlotRequest) => slot.dayOfWeek
      );
      expect(sentDays).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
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

    it('deletes the schedule and closes the dialog when it was cleared', async () => {
      const { overwriteSchedule, deleteSchedule, setDialogOpen } = setupDialog({
        existingSlots: [mondayEveningSlot],
      });
      clickButton(/clear schedule/i);
      clickButton(/save/i);

      await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
      expect(deleteSchedule).toHaveBeenCalled();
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

    it('shows a generic error and closes the dialog when saving throws', async () => {
      const { overwriteSchedule, setDialogOpen } = setupDialog();
      overwriteSchedule.mockRejectedValue(new Error('network'));
      addSlotForDays(['Monday']);
      clickButton(/save/i);

      await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
      expect(toast.error).toHaveBeenCalledWith('Schedule update failed');
    });

    it('shows a generic error and closes the dialog when deleting throws', async () => {
      const { deleteSchedule, setDialogOpen } = setupDialog({
        existingSlots: [mondayEveningSlot],
      });
      deleteSchedule.mockRejectedValue(new Error('network'));
      clickButton(/clear schedule/i);
      clickButton(/save/i);

      await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
      expect(toast.error).toHaveBeenCalledWith('Schedule update failed');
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
