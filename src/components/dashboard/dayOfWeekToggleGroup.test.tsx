import { fireEvent, render, screen } from '@testing-library/react';
import DayOfWeekToggleGroup from './dayOfWeekToggleGroup';

const EVERY_DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKENDS = ['Sat', 'Sun'];

/** Renders the toggle group with the given selection and returns the onValueChange mock. */
function setupToggleGroup(value: string[], disabled = false) {
  const onValueChange = jest.fn();
  render(
    <DayOfWeekToggleGroup
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    />
  );
  return onValueChange;
}

/** Returns the names of the preset buttons that are currently pressed. */
function getPressedPresetNames(): string[] {
  return ['Every day', 'Weekdays', 'Weekends'].filter(
    (presetName) =>
      screen
        .getByRole('button', { name: presetName })
        .getAttribute('aria-pressed') === 'true'
  );
}

describe('DayOfWeekToggleGroup', () => {
  describe('day buttons', () => {
    it('renders the days Monday through Sunday with full names for screen readers', () => {
      setupToggleGroup([]);
      const dayNames = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ];

      dayNames.forEach((dayName) => {
        expect(
          screen.getByRole('button', { name: dayName })
        ).toBeInTheDocument();
      });
    });

    it('shows two letter day labels', () => {
      setupToggleGroup([]);
      const dayLabels = screen
        .getAllByRole('button', { pressed: false })
        .slice(0, 7)
        .map((button) => button.textContent);

      expect(dayLabels).toEqual(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
    });

    it('marks the selected days as pressed', () => {
      setupToggleGroup(['Tue', 'Sat']);

      expect(screen.getByRole('button', { name: 'Tuesday' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    });

    it('adds a day when it is pressed, keeping Monday-first order', () => {
      const onValueChange = setupToggleGroup(['Wed']);
      fireEvent.click(screen.getByRole('button', { name: 'Monday' }));
      expect(onValueChange).toHaveBeenCalledWith(['Mon', 'Wed']);
    });

    it('puts Sunday last when it is added', () => {
      const onValueChange = setupToggleGroup(['Mon']);
      fireEvent.click(screen.getByRole('button', { name: 'Sunday' }));
      expect(onValueChange).toHaveBeenCalledWith(['Mon', 'Sun']);
    });

    it('sorts an unsorted incoming selection when a day is added', () => {
      const onValueChange = setupToggleGroup(['Sun', 'Fri']);
      fireEvent.click(screen.getByRole('button', { name: 'Tuesday' }));
      expect(onValueChange).toHaveBeenCalledWith(['Tue', 'Fri', 'Sun']);
    });

    it('removes a day when it is pressed again', () => {
      const onValueChange = setupToggleGroup(['Mon', 'Wed']);
      fireEvent.click(screen.getByRole('button', { name: 'Monday' }));
      expect(onValueChange).toHaveBeenCalledWith(['Wed']);
    });

    it('reports an empty list when the last day is removed', () => {
      const onValueChange = setupToggleGroup(['Mon']);
      fireEvent.click(screen.getByRole('button', { name: 'Monday' }));
      expect(onValueChange).toHaveBeenCalledWith([]);
    });
  });

  describe('presets', () => {
    it.each([
      ['Every day', EVERY_DAY],
      ['Weekdays', WEEKDAYS],
      ['Weekends', WEEKENDS],
    ])('selects the %s preset', (presetName, expectedDays) => {
      const onValueChange = setupToggleGroup([]);
      fireEvent.click(screen.getByRole('button', { name: presetName }));
      expect(onValueChange).toHaveBeenCalledWith(expectedDays);
    });

    it.each([
      ['Every day', EVERY_DAY],
      ['Weekdays', WEEKDAYS],
      ['Weekends', WEEKENDS],
    ])(
      'marks %s as pressed when exactly its days are selected',
      (presetName, days) => {
        setupToggleGroup(days);
        expect(getPressedPresetNames()).toEqual([presetName]);
      }
    );

    it('matches a preset regardless of the order the days are in', () => {
      setupToggleGroup(['Sun', 'Sat']);
      expect(getPressedPresetNames()).toEqual(['Weekends']);
    });

    it('marks no preset as pressed for a partial or mixed selection', () => {
      setupToggleGroup(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
      expect(getPressedPresetNames()).toEqual([]);
    });

    it('marks no preset as pressed when nothing is selected', () => {
      setupToggleGroup([]);
      expect(getPressedPresetNames()).toEqual([]);
    });

    it('clears the selection when the pressed preset is pressed again', () => {
      const onValueChange = setupToggleGroup(['Sat', 'Sun']);
      fireEvent.click(screen.getByRole('button', { name: 'Weekends' }));
      expect(onValueChange).toHaveBeenCalledWith([]);
    });

    it('replaces the selection when a different preset is pressed', () => {
      const onValueChange = setupToggleGroup(WEEKDAYS);
      fireEvent.click(screen.getByRole('button', { name: 'Weekends' }));
      expect(onValueChange).toHaveBeenCalledWith(WEEKENDS);
    });
  });

  describe('disabled', () => {
    it('disables every day and preset button', () => {
      setupToggleGroup([], true);
      screen.getAllByRole('button').forEach((button) => {
        expect(button).toBeDisabled();
      });
    });

    it('ignores presses', () => {
      const onValueChange = setupToggleGroup([], true);

      fireEvent.click(screen.getByRole('button', { name: 'Monday' }));
      fireEvent.click(screen.getByRole('button', { name: 'Every day' }));

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
});
