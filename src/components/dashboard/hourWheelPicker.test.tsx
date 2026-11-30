import { act, fireEvent, render, screen } from '@testing-library/react';
import HourWheelPicker, {
  getIndexForKey,
  getWheelIndexFromScroll,
} from './hourWheelPicker';
import { createHoursInDayArray } from '@/lib/availabilityUtils';
import { HourOfDay } from '@/types/ScheduleTypes';

const ROW_HEIGHT_PX = 32;
const SCROLL_SETTLE_MS = 100;
const startHours = createHoursInDayArray().filter((hour) => hour.hour < 24);
const formatTwelveHour = (hour: HourOfDay) => hour.twelveHourStr;
const formatTwentyFourHour = (hour: HourOfDay) => hour.absHourStr;

type WheelOptions = {
  hours?: HourOfDay[];
  formatHour?: (hour: HourOfDay) => string;
  disabled?: boolean;
};

/** Builds the wheel element so tests can render and re-render it with the same props. */
function buildWheel(
  value: number,
  onChange: jest.Mock,
  {
    hours = startHours,
    formatHour = formatTwelveHour,
    disabled = false,
  }: WheelOptions = {}
) {
  return (
    <HourWheelPicker
      label="From"
      hours={hours}
      value={value}
      onChange={onChange}
      formatHour={formatHour}
      disabled={disabled}
    />
  );
}

/** Renders the wheel and returns the onChange mock and rerender function. */
function setupWheel(value: number, options: WheelOptions = {}) {
  const onChange = jest.fn();
  const view = render(buildWheel(value, onChange, options));
  return { onChange, rerender: view.rerender };
}

/** Simulates the wheel being scrolled so the given row index sits in the center. */
function scrollWheelToIndex(index: number) {
  const listbox = screen.getByRole('listbox', { name: 'From' });
  listbox.scrollTop = index * ROW_HEIGHT_PX;
  fireEvent.scroll(listbox);
}

const scrollToMock = jest.fn();

beforeAll(() => {
  Element.prototype.scrollTo = scrollToMock;
});

beforeEach(() => {
  scrollToMock.mockClear();
});

describe('getWheelIndexFromScroll', () => {
  it('rounds to the nearest row', () => {
    expect(getWheelIndexFromScroll(0, 32, 24)).toBe(0);
    expect(getWheelIndexFromScroll(47, 32, 24)).toBe(1);
    expect(getWheelIndexFromScroll(49, 32, 24)).toBe(2);
  });

  it('clamps to the first and last rows', () => {
    expect(getWheelIndexFromScroll(-40, 32, 24)).toBe(0);
    expect(getWheelIndexFromScroll(5000, 32, 24)).toBe(23);
  });

  it('returns undefined when there are no rows', () => {
    expect(getWheelIndexFromScroll(0, 32, 0)).toBeUndefined();
  });
});

describe('getIndexForKey', () => {
  it('moves one row with the arrow keys', () => {
    expect(getIndexForKey('ArrowUp', 5, 24)).toBe(4);
    expect(getIndexForKey('ArrowDown', 5, 24)).toBe(6);
  });

  it('stays on the first and last rows instead of wrapping', () => {
    expect(getIndexForKey('ArrowUp', 0, 24)).toBe(0);
    expect(getIndexForKey('ArrowDown', 23, 24)).toBe(23);
  });

  it('moves a page with PageUp and PageDown, stopping at the ends', () => {
    expect(getIndexForKey('PageUp', 2, 24)).toBe(0);
    expect(getIndexForKey('PageDown', 5, 24)).toBe(9);
    expect(getIndexForKey('PageDown', 22, 24)).toBe(23);
  });

  it('jumps to the ends with Home and End', () => {
    expect(getIndexForKey('Home', 10, 24)).toBe(0);
    expect(getIndexForKey('End', 10, 24)).toBe(23);
  });

  it('moves to the first row when nothing is selected yet', () => {
    expect(getIndexForKey('ArrowDown', -1, 24)).toBe(0);
    expect(getIndexForKey('ArrowUp', -1, 24)).toBe(0);
  });

  it('works with a single row', () => {
    expect(getIndexForKey('ArrowDown', 0, 1)).toBe(0);
    expect(getIndexForKey('End', 0, 1)).toBe(0);
  });

  it('returns undefined when there are no rows', () => {
    expect(getIndexForKey('End', 0, 0)).toBeUndefined();
    expect(getIndexForKey('ArrowDown', 0, 0)).toBeUndefined();
  });

  it('ignores other keys', () => {
    expect(getIndexForKey('a', 10, 24)).toBeUndefined();
    expect(getIndexForKey('Tab', 10, 24)).toBeUndefined();
  });
});

describe('HourWheelPicker', () => {
  describe('rendering', () => {
    it('labels the listbox and marks only the current value as selected', () => {
      setupWheel(18);
      const listbox = screen.getByRole('listbox', { name: 'From' });
      const selectedOption = screen.getByRole('option', { name: '6p' });

      expect(selectedOption).toHaveAttribute('aria-selected', 'true');
      expect(listbox).toHaveAttribute(
        'aria-activedescendant',
        selectedOption.id
      );
      expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);
    });

    it('renders 24 hour labels when given a 24 hour formatter', () => {
      setupWheel(18, { formatHour: formatTwentyFourHour });
      expect(screen.getByRole('option', { name: '18h' })).toBeInTheDocument();
    });

    it('selects nothing when the value is not one of the hours', () => {
      setupWheel(99);
      const listbox = screen.getByRole('listbox', { name: 'From' });

      expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(
        0
      );
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });

    it('renders without options when there are no hours', () => {
      setupWheel(18, { hours: [] });
      expect(screen.queryAllByRole('option')).toHaveLength(0);
    });
  });

  describe('keyboard', () => {
    it('selects the next and previous hour with the arrow keys', () => {
      const { onChange } = setupWheel(18);
      const listbox = screen.getByRole('listbox', { name: 'From' });

      fireEvent.keyDown(listbox, { key: 'ArrowDown' });
      fireEvent.keyDown(listbox, { key: 'ArrowUp' });

      expect(onChange).toHaveBeenNthCalledWith(1, 19);
      expect(onChange).toHaveBeenNthCalledWith(2, 17);
    });

    it('jumps to the first and last hours with Home and End', () => {
      const { onChange } = setupWheel(18);
      const listbox = screen.getByRole('listbox', { name: 'From' });

      fireEvent.keyDown(listbox, { key: 'Home' });
      fireEvent.keyDown(listbox, { key: 'End' });

      expect(onChange).toHaveBeenNthCalledWith(1, 0);
      expect(onChange).toHaveBeenNthCalledWith(2, 23);
    });

    it('does not report a change when already at the first or last hour', () => {
      const { onChange, rerender } = setupWheel(0);
      const listbox = screen.getByRole('listbox', { name: 'From' });
      fireEvent.keyDown(listbox, { key: 'ArrowUp' });
      fireEvent.keyDown(listbox, { key: 'Home' });

      rerender(buildWheel(23, onChange));
      fireEvent.keyDown(listbox, { key: 'ArrowDown' });
      fireEvent.keyDown(listbox, { key: 'End' });

      expect(onChange).not.toHaveBeenCalled();
    });

    it('selects the first hour on ArrowDown when nothing is selected', () => {
      const { onChange } = setupWheel(99);
      fireEvent.keyDown(screen.getByRole('listbox', { name: 'From' }), {
        key: 'ArrowDown',
      });
      expect(onChange).toHaveBeenCalledWith(0);
    });

    it('selects a focused option with Enter or Space', () => {
      const { onChange } = setupWheel(18);

      fireEvent.keyDown(screen.getByRole('option', { name: '9p' }), {
        key: 'Enter',
      });
      fireEvent.keyDown(screen.getByRole('option', { name: '8p' }), {
        key: ' ',
      });

      expect(onChange).toHaveBeenNthCalledWith(1, 21);
      expect(onChange).toHaveBeenNthCalledWith(2, 20);
    });

    it('ignores unrelated keys and does not throw with no hours', () => {
      const { onChange } = setupWheel(18, { hours: [] });
      const listbox = screen.getByRole('listbox', { name: 'From' });

      fireEvent.keyDown(listbox, { key: 'a' });
      fireEvent.keyDown(listbox, { key: 'End' });

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('mouse', () => {
    it('selects an hour when it is clicked', () => {
      const { onChange } = setupWheel(18);
      fireEvent.click(screen.getByRole('option', { name: '9p' }));
      expect(onChange).toHaveBeenCalledWith(21);
    });

    it('does not report a change when the selected hour is clicked', () => {
      const { onChange } = setupWheel(18);
      fireEvent.click(screen.getByRole('option', { name: '6p' }));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('scrolling', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('selects the centered hour once scrolling settles', () => {
      const { onChange } = setupWheel(18);

      scrollWheelToIndex(20);
      expect(onChange).not.toHaveBeenCalled();

      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));
      expect(onChange).toHaveBeenCalledWith(20);
    });

    it('only reports the final hour after a burst of scroll events', () => {
      const { onChange } = setupWheel(18);

      scrollWheelToIndex(19);
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS / 2));
      scrollWheelToIndex(21);
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(21);
    });

    it('does not report a change when it settles on the current hour', () => {
      const { onChange } = setupWheel(18);

      scrollWheelToIndex(18);
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));

      expect(onChange).not.toHaveBeenCalled();
    });

    it('clamps an overscroll past the end to the last hour', () => {
      const { onChange } = setupWheel(18);

      scrollWheelToIndex(40);
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));

      expect(onChange).toHaveBeenCalledWith(23);
    });

    it('does not fire a pending selection after unmounting', () => {
      const onChange = jest.fn();
      const { unmount } = render(buildWheel(18, onChange));

      scrollWheelToIndex(20);
      unmount();
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('scrolling into view', () => {
    it('jumps to the value instantly on first render', () => {
      setupWheel(18);
      expect(scrollToMock).toHaveBeenCalledWith({
        top: 18 * ROW_HEIGHT_PX,
        behavior: 'instant',
      });
    });

    it('scrolls smoothly when the value changes afterwards', () => {
      const { onChange, rerender } = setupWheel(18);
      rerender(buildWheel(20, onChange));

      expect(scrollToMock).toHaveBeenLastCalledWith({
        top: 20 * ROW_HEIGHT_PX,
        behavior: 'smooth',
      });
    });

    it('scrolls to the new position when the hour list shifts', () => {
      const endHours = createHoursInDayArray().filter((hour) => hour.hour > 18);
      const shiftedEndHours = endHours.filter((hour) => hour.hour > 20);
      const onChange = jest.fn();
      const { rerender } = render(
        buildWheel(22, onChange, { hours: endHours })
      );

      rerender(buildWheel(22, onChange, { hours: shiftedEndHours }));

      expect(scrollToMock).toHaveBeenLastCalledWith({
        top: 1 * ROW_HEIGHT_PX,
        behavior: 'smooth',
      });
    });

    it('does not scroll when the value is not one of the hours', () => {
      setupWheel(99);
      expect(scrollToMock).not.toHaveBeenCalled();
    });
  });

  describe('disabled', () => {
    it('is removed from the tab order and marked disabled', () => {
      setupWheel(18, { disabled: true });
      const listbox = screen.getByRole('listbox', { name: 'From' });

      expect(listbox).toHaveAttribute('tabindex', '-1');
      expect(listbox).toHaveAttribute('aria-disabled', 'true');
    });

    it('ignores keyboard, click and option key input', () => {
      const { onChange } = setupWheel(18, { disabled: true });
      const listbox = screen.getByRole('listbox', { name: 'From' });
      const option = screen.getByRole('option', { name: '9p' });

      fireEvent.keyDown(listbox, { key: 'ArrowDown' });
      fireEvent.click(option);
      fireEvent.keyDown(option, { key: 'Enter' });

      expect(onChange).not.toHaveBeenCalled();
    });

    it('ignores scrolling', () => {
      jest.useFakeTimers();
      const { onChange } = setupWheel(18, { disabled: true });

      scrollWheelToIndex(20);
      act(() => jest.advanceTimersByTime(SCROLL_SETTLE_MS));

      expect(onChange).not.toHaveBeenCalled();
      jest.useRealTimers();
    });
  });
});
