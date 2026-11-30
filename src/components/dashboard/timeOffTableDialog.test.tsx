import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/dialog';
import { TimeOffTableDialog } from './timeOffTableDialog';
import { useSchedule, useUser } from '@/contexts';
import { TimeOff } from '@/types/ScheduleTypes';

jest.mock('@/contexts', () => ({
  useUser: jest.fn(),
  useSchedule: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: { error: jest.fn(), info: jest.fn() },
}));

const mockUseUser = useUser as jest.Mock;
const mockUseSchedule = useSchedule as jest.Mock;

const TODAY = new Date(2026, 11, 1, 9, 0, 0);
const PICKED_DAY_LABEL = /December 2nd, 2026/;

/** Returns an ISO timestamp for the picked day (Dec 2, 2026) at the given local time. */
function pickedDayAt(
  hours: number,
  minutes = 0,
  seconds = 0,
  milliseconds = 0
): string {
  return new Date(
    2026,
    11,
    2,
    hours,
    minutes,
    seconds,
    milliseconds
  ).toISOString();
}

type SetupOptions = {
  existingTimeOffs?: TimeOff[];
  twelveHourClock?: boolean;
  isLoading?: boolean;
  addTimeOffResponse?: string[] | void;
};

/** Renders the dialog with mocked user and schedule contexts and returns the mocks. */
function setupDialog({
  existingTimeOffs = [],
  twelveHourClock = true,
  isLoading = false,
  addTimeOffResponse = undefined,
}: SetupOptions = {}) {
  const addTimeOff = jest.fn().mockResolvedValue(addTimeOffResponse);
  const setDialogOpen = jest.fn();

  mockUseUser.mockReturnValue({ user: { twelveHourClock } });
  mockUseSchedule.mockReturnValue({
    availability: { weeklyAvailabilitySlots: [], timeOffs: existingTimeOffs },
    isLoading,
    addTimeOff,
  });

  render(
    <Dialog open>
      <TimeOffTableDialog setDialogOpen={setDialogOpen} />
    </Dialog>
  );

  return { addTimeOff, setDialogOpen };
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

/** Picks December 2nd, 2026 in the calendar. */
function pickDate() {
  fireEvent.click(screen.getByRole('button', { name: PICKED_DAY_LABEL }));
}

/** Returns the Save button. */
function getSaveButton() {
  return screen.getByRole('button', { name: /save/i });
}

/** Returns the All day toggle button. */
function getAllDayButton() {
  return screen.getByRole('button', { name: 'All day' });
}

/** Returns the button that shows and hides the comment box. */
function getCommentButton() {
  return screen.getByRole('button', { name: 'Comment' });
}

/** Returns the comment box, or null while it is hidden. */
function queryCommentBox() {
  return screen.queryByPlaceholderText("What's this time off for?");
}

/** Replaces the text in the open comment box. */
function typeComment(text: string) {
  fireEvent.change(screen.getByPlaceholderText("What's this time off for?"), {
    target: { value: text },
  });
}

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: TODAY });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('TimeOffTableDialog', () => {
  describe('initial state', () => {
    it('defaults the hours to 6p - 10p with All day unchecked', () => {
      setupDialog();

      expect(getSelectedHourLabel('From')).toBe('6p');
      expect(getSelectedHourLabel('Until')).toBe('10p');
      expect(getAllDayButton()).toHaveAttribute('aria-pressed', 'false');
    });

    it('disables Save until a date is picked', () => {
      setupDialog();
      expect(getSaveButton()).toBeDisabled();

      pickDate();
      expect(getSaveButton()).toBeEnabled();
    });

    it('shows hours in 24 hour format when the user prefers it', () => {
      setupDialog({ twelveHourClock: false });
      expect(getSelectedHourLabel('From')).toBe('18h');
      expect(getSelectedHourLabel('Until')).toBe('22h');
    });
  });

  describe('bookable dates', () => {
    it('does not allow booking today', () => {
      setupDialog();
      expect(
        screen.getByRole('button', { name: /December 1st, 2026/ })
      ).toBeDisabled();
    });

    it('does not allow navigating back to earlier months', () => {
      setupDialog();
      expect(
        screen.getByRole('button', { name: /previous month/i })
      ).toHaveAttribute('aria-disabled', 'true');
    });

    it('allows booking from tomorrow', () => {
      setupDialog();
      expect(
        screen.getByRole('button', { name: PICKED_DAY_LABEL })
      ).toBeEnabled();
    });

    it('opens on next month when tomorrow is in next month', () => {
      jest.setSystemTime(new Date(2026, 11, 31, 9, 0, 0));
      setupDialog();

      expect(
        screen.getByRole('button', { name: /January 1st, 2027/ })
      ).toBeEnabled();
      expect(
        screen.queryByRole('button', { name: /December 31st, 2026/ })
      ).not.toBeInTheDocument();
    });

    it('allows booking until 90 days from today but not after', () => {
      jest.setSystemTime(new Date(2026, 11, 31, 9, 0, 0));
      setupDialog();
      fireEvent.click(screen.getByRole('button', { name: /next month/i }));
      fireEvent.click(screen.getByRole('button', { name: /next month/i }));

      expect(
        screen.getByRole('button', { name: /March 31st, 2027/ })
      ).toBeEnabled();
      expect(
        screen.queryByRole('button', { name: /April 1st, 2027/ })
      ).not.toBeInTheDocument();
    });
  });

  describe('while loading', () => {
    it('hides the calendar and disables the hours, All day and Save', () => {
      setupDialog({ isLoading: true });

      expect(getAllDayButton()).toBeDisabled();
      expect(
        screen.queryByRole('button', { name: PICKED_DAY_LABEL })
      ).not.toBeInTheDocument();
      expect(screen.getByRole('listbox', { name: 'From' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(getSaveButton()).toBeDisabled();
    });
  });

  describe('hours', () => {
    it('pushes Until forward when From moves past it', () => {
      setupDialog();
      pressKey('From', 'End');

      expect(getSelectedHourLabel('From')).toBe('11p');
      expect(getSelectedHourLabel('Until')).toBe('12a');
    });
  });

  describe('All day', () => {
    it('sets the hours to 12a - 12a and locks the wheels', () => {
      setupDialog();
      fireEvent.click(getAllDayButton());

      expect(getAllDayButton()).toHaveAttribute('aria-pressed', 'true');
      expect(getSelectedHourLabel('From')).toBe('12a');
      expect(getSelectedHourLabel('Until')).toBe('12a');
      expect(screen.getByRole('listbox', { name: 'From' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(screen.getByRole('listbox', { name: 'Until' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('ignores wheel input while checked', () => {
      setupDialog();
      fireEvent.click(getAllDayButton());
      pressKey('From', 'ArrowDown');

      expect(getSelectedHourLabel('From')).toBe('12a');
    });

    it('restores 6p - 10p and unlocks the wheels when unchecked', () => {
      setupDialog();
      fireEvent.click(getAllDayButton());
      fireEvent.click(getAllDayButton());

      expect(getAllDayButton()).toHaveAttribute('aria-pressed', 'false');
      expect(getSelectedHourLabel('From')).toBe('6p');
      expect(getSelectedHourLabel('Until')).toBe('10p');
      expect(screen.getByRole('listbox', { name: 'From' })).toHaveAttribute(
        'aria-disabled',
        'false'
      );
    });
  });

  describe('comment', () => {
    it('hides the comment box until the comment button is pressed', () => {
      setupDialog();

      expect(queryCommentBox()).not.toBeInTheDocument();
      expect(getCommentButton()).toHaveAttribute('aria-pressed', 'false');
    });

    it('shows and focuses the comment box when the comment button is pressed', () => {
      setupDialog();
      fireEvent.click(getCommentButton());

      expect(queryCommentBox()).toBeInTheDocument();
      expect(queryCommentBox()).toHaveFocus();
      expect(getCommentButton()).toHaveAttribute('aria-pressed', 'true');
    });

    it('hides and clears the comment box when the comment button is pressed again', () => {
      setupDialog();
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      fireEvent.click(getCommentButton());

      expect(queryCommentBox()).not.toBeInTheDocument();
      expect(getCommentButton()).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(getCommentButton());
      expect(queryCommentBox()).toHaveValue('');
    });

    it('keeps the comment while other fields change', () => {
      setupDialog();
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      pickDate();
      fireEvent.click(getAllDayButton());

      expect(queryCommentBox()).toHaveValue('Travelling');
    });
  });

  describe('saving', () => {
    it('sends the picked date with the selected hours and comment, then closes', async () => {
      const { addTimeOff, setDialogOpen } = setupDialog();
      pickDate();
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(setDialogOpen).toHaveBeenCalledWith(false));
      expect(addTimeOff).toHaveBeenCalledWith({
        id: `${pickedDayAt(18)},${pickedDayAt(22)}`,
        startTime: pickedDayAt(18),
        endTime: pickedDayAt(22),
        comment: 'Travelling',
      });
    });

    it('sends no comment when the comment box was never opened', async () => {
      const { addTimeOff } = setupDialog();
      pickDate();
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(addTimeOff).toHaveBeenCalled());
      expect(addTimeOff).toHaveBeenCalledWith(
        expect.objectContaining({ comment: undefined })
      );
    });

    it('sends no comment when the comment was typed and then erased', async () => {
      const { addTimeOff } = setupDialog();
      pickDate();
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      typeComment('');
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(addTimeOff).toHaveBeenCalled());
      expect(addTimeOff).toHaveBeenCalledWith(
        expect.objectContaining({ comment: undefined })
      );
    });

    it('sends no comment when the comment box was closed after typing', async () => {
      const { addTimeOff } = setupDialog();
      pickDate();
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      fireEvent.click(getCommentButton());
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(addTimeOff).toHaveBeenCalled());
      expect(addTimeOff).toHaveBeenCalledWith(
        expect.objectContaining({ comment: undefined })
      );
    });

    it('sends an all day request from midnight to the last millisecond of the day', async () => {
      const { addTimeOff } = setupDialog();
      pickDate();
      fireEvent.click(getAllDayButton());
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(addTimeOff).toHaveBeenCalled());
      expect(addTimeOff).toHaveBeenCalledWith(
        expect.objectContaining({
          startTime: pickedDayAt(0),
          endTime: pickedDayAt(23, 59, 59, 999),
        })
      );
    });

    it('sends end of day as the last millisecond when Until is 12a', async () => {
      const { addTimeOff } = setupDialog();
      pickDate();
      pressKey('Until', 'End');
      fireEvent.click(getSaveButton());

      await waitFor(() => expect(addTimeOff).toHaveBeenCalled());
      expect(addTimeOff).toHaveBeenCalledWith(
        expect.objectContaining({
          startTime: pickedDayAt(18),
          endTime: pickedDayAt(23, 59, 59, 999),
        })
      );
    });

    it('skips a duplicate time off and closes without calling the API', () => {
      const { addTimeOff, setDialogOpen } = setupDialog({
        existingTimeOffs: [
          {
            id: 'time-off-1',
            userId: 'user-1',
            playerId: undefined,
            startTime: pickedDayAt(18),
            endTime: pickedDayAt(22),
            comment: undefined,
          },
        ],
      });
      pickDate();
      fireEvent.click(getSaveButton());

      expect(toast.error).toHaveBeenCalledWith(
        'Duplicate time off found. Skipping...'
      );
      expect(addTimeOff).not.toHaveBeenCalled();
      expect(setDialogOpen).toHaveBeenCalledWith(false);
    });

    it('shows the API error and keeps the dialog open when saving is rejected', async () => {
      const { setDialogOpen } = setupDialog({
        addTimeOffResponse: ['Time off overlaps'],
      });
      pickDate();
      fireEvent.click(getSaveButton());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith('Time off overlaps')
      );
      expect(setDialogOpen).not.toHaveBeenCalled();
    });

    it('shows a generic error and keeps the dialog open when saving throws', async () => {
      const { addTimeOff, setDialogOpen } = setupDialog();
      addTimeOff.mockRejectedValue(new Error('network'));
      pickDate();
      fireEvent.click(getSaveButton());

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith('Adding new timeOff failed')
      );
      expect(setDialogOpen).not.toHaveBeenCalled();
    });
  });

  describe('cancelling', () => {
    it('resets the date, hours, All day and comment', () => {
      setupDialog();
      pickDate();
      fireEvent.click(getAllDayButton());
      fireEvent.click(getCommentButton());
      typeComment('Travelling');
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(getSaveButton()).toBeDisabled();
      expect(getAllDayButton()).toHaveAttribute('aria-pressed', 'false');
      expect(getSelectedHourLabel('From')).toBe('6p');
      expect(queryCommentBox()).not.toBeInTheDocument();
      expect(getCommentButton()).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(getCommentButton());
      expect(queryCommentBox()).toHaveValue('');
    });
  });
});
