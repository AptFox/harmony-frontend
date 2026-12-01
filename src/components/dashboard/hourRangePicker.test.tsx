import { fireEvent, render, screen, within } from '@testing-library/react';
import HourRangePicker from './hourRangePicker';
import { createHoursInDayArray } from '@/lib/availabilityUtils';

const hoursInDay = createHoursInDayArray();

/** Renders the range picker for the given hours and returns the onChange mock. */
function setupRangePicker(
  startHour: number,
  endHour: number,
  disabled = false
) {
  const onChange = jest.fn();
  render(
    <HourRangePicker
      hoursInDay={hoursInDay}
      startHour={startHour}
      endHour={endHour}
      onChange={onChange}
      formatHour={(hour) => hour.twelveHourStr}
      disabled={disabled}
    />
  );
  return onChange;
}

/** Returns the visible labels of the options in the named wheel. */
function getOptionLabels(wheelName: 'From' | 'Until'): string[] {
  const listbox = screen.getByRole('listbox', { name: wheelName });
  return within(listbox)
    .getAllByRole('option')
    .map((option) => option.textContent ?? '');
}

/** Presses a key on the named wheel. */
function pressKey(wheelName: 'From' | 'Until', key: string) {
  fireEvent.keyDown(screen.getByRole('listbox', { name: wheelName }), { key });
}

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

describe('HourRangePicker', () => {
  describe('available hours', () => {
    it('offers start hours from 12a through 11p, never the end of day', () => {
      setupRangePicker(18, 22);
      const fromLabels = getOptionLabels('From');

      expect(fromLabels).toHaveLength(24);
      expect(fromLabels[0]).toBe('12a');
      expect(fromLabels[23]).toBe('11p');
    });

    it('only offers end hours after the start hour', () => {
      setupRangePicker(20, 22);
      expect(getOptionLabels('Until')).toEqual(['9p', '10p', '11p', '12a']);
    });

    it('offers every later hour through end of day when starting at midnight', () => {
      setupRangePicker(0, 24);
      const untilLabels = getOptionLabels('Until');

      expect(untilLabels).toHaveLength(24);
      expect(untilLabels[0]).toBe('1a');
      expect(untilLabels[23]).toBe('12a');
    });

    it('only offers end of day when starting at 11p', () => {
      setupRangePicker(23, 24);
      expect(getOptionLabels('Until')).toEqual(['12a']);
    });
  });

  describe('changing the start hour', () => {
    it('keeps the end hour when the start hour stays before it', () => {
      const onChange = setupRangePicker(18, 22);
      pressKey('From', 'ArrowDown');
      expect(onChange).toHaveBeenCalledWith(19, 22);
    });

    it('pushes the end hour forward when the start hour reaches it', () => {
      const onChange = setupRangePicker(21, 22);
      pressKey('From', 'ArrowDown');
      expect(onChange).toHaveBeenCalledWith(22, 23);
    });

    it('pushes the end hour forward when the start hour jumps past it', () => {
      const onChange = setupRangePicker(18, 19);
      pressKey('From', 'End');
      expect(onChange).toHaveBeenCalledWith(23, 24);
    });

    it('keeps the end hour when the start hour moves earlier', () => {
      const onChange = setupRangePicker(18, 19);
      pressKey('From', 'Home');
      expect(onChange).toHaveBeenCalledWith(0, 19);
    });
  });

  describe('changing the end hour', () => {
    it('keeps the start hour', () => {
      const onChange = setupRangePicker(18, 22);
      pressKey('Until', 'ArrowDown');
      expect(onChange).toHaveBeenCalledWith(18, 23);
    });

    it('cannot move the end hour to or before the start hour', () => {
      const onChange = setupRangePicker(18, 19);
      pressKey('Until', 'ArrowUp');
      pressKey('Until', 'Home');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('can select end of day', () => {
      const onChange = setupRangePicker(18, 22);
      pressKey('Until', 'End');
      expect(onChange).toHaveBeenCalledWith(18, 24);
    });
  });

  describe('disabled', () => {
    it('disables both wheels', () => {
      const onChange = setupRangePicker(0, 24, true);

      expect(screen.getByRole('listbox', { name: 'From' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(screen.getByRole('listbox', { name: 'Until' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );

      pressKey('From', 'ArrowDown');
      pressKey('Until', 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
