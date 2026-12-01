import { fireEvent, render, screen } from '@testing-library/react';
import PresetButton from './presetButton';

/** Renders the preset button and returns the onClick mock. */
function setupPresetButton(pressed: boolean, disabled = false) {
  const onClick = jest.fn();
  render(
    <PresetButton pressed={pressed} onClick={onClick} disabled={disabled}>
      All day
    </PresetButton>
  );
  return onClick;
}

describe('PresetButton', () => {
  it('renders its label as the accessible name', () => {
    setupPresetButton(false);
    expect(screen.getByRole('button', { name: 'All day' })).toBeInTheDocument();
  });

  it('uses ariaLabel as the accessible name for icon-only content', () => {
    render(
      <PresetButton pressed={false} onClick={jest.fn()} ariaLabel="Comment">
        <svg />
      </PresetButton>
    );
    expect(screen.getByRole('button', { name: 'Comment' })).toBeInTheDocument();
  });

  it('lets className override the default size', () => {
    render(
      <PresetButton pressed={false} onClick={jest.fn()} className="h-10 flex-1">
        All day
      </PresetButton>
    );
    const button = screen.getByRole('button', { name: 'All day' });

    expect(button).toHaveClass('h-10', 'flex-1');
    expect(button).not.toHaveClass('h-7');
  });

  it.each([
    [true, 'true'],
    [false, 'false'],
  ])('reports pressed=%s through aria-pressed', (pressed, ariaPressed) => {
    setupPresetButton(pressed);
    expect(screen.getByRole('button', { name: 'All day' })).toHaveAttribute(
      'aria-pressed',
      ariaPressed
    );
  });

  it('calls onClick when pressed', () => {
    const onClick = setupPresetButton(false);
    fireEvent.click(screen.getByRole('button', { name: 'All day' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not submit a surrounding form', () => {
    setupPresetButton(false);
    expect(screen.getByRole('button', { name: 'All day' })).toHaveAttribute(
      'type',
      'button'
    );
  });

  it('ignores presses while disabled', () => {
    const onClick = setupPresetButton(false, true);
    const button = screen.getByRole('button', { name: 'All day' });

    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
