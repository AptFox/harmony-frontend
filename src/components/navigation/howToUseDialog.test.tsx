import { fireEvent, render, screen } from '@testing-library/react';
import HowToUseDialog from './howToUseDialog';

describe('HowToUseDialog', () => {
  it('opens on the My Schedule tips', () => {
    render(<HowToUseDialog />);

    fireEvent.click(screen.getByRole('button', { name: 'How to use' }));

    expect(
      screen.getByRole('dialog', { name: 'How to use' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Your schedule repeats every week/)
    ).toBeInTheDocument();
  });

  it('shows the My Team tips when that tab is chosen', () => {
    render(<HowToUseDialog />);
    fireEvent.click(screen.getByRole('button', { name: 'How to use' }));

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'My Team' }));

    expect(
      screen.getByText('Tap an hour to see who is available.')
    ).toBeInTheDocument();
  });
});
