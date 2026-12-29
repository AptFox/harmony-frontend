import { fireEvent, render, screen } from '@testing-library/react';
import HowToUseDialog from './howToUseDialog';

describe('HowToUseDialog', () => {
  it('opens on the Schedule tips', () => {
    render(<HowToUseDialog />);

    fireEvent.click(screen.getByRole('button', { name: 'How to use' }));

    expect(
      screen.getByRole('dialog', { name: 'How to use' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Your schedule repeats every week/)
    ).toBeInTheDocument();
  });

  it("explains that confirmations reset on Monday in the league's time zone", () => {
    render(<HowToUseDialog />);

    fireEvent.click(screen.getByRole('button', { name: 'How to use' }));

    expect(
      screen.getByText(
        /Confirmations reset every Monday at midnight in your league's time zone/
      )
    ).toBeInTheDocument();
  });

  it('shows the Team tips when that tab is chosen', () => {
    render(<HowToUseDialog />);
    fireEvent.click(screen.getByRole('button', { name: 'How to use' }));

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Team' }));

    expect(
      screen.getByText('Tap an hour to see who is available.')
    ).toBeInTheDocument();
  });
});
