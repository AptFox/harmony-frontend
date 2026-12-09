import { render, screen, fireEvent } from '@testing-library/react';
import ExpandedCardDialog from './expandedCardDialog';

describe('ExpandedCardDialog', () => {
  it('keeps the dialog closed until the expand button is pressed', () => {
    render(
      <ExpandedCardDialog title="My Schedule">
        <p>schedule grid</p>
      </ExpandedCardDialog>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens a dialog titled after the card that shows its content', () => {
    render(
      <ExpandedCardDialog title="My Schedule">
        <p>schedule grid</p>
      </ExpandedCardDialog>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Expand My Schedule' }));

    const dialog = screen.getByRole('dialog', { name: 'My Schedule' });
    expect(dialog).toHaveTextContent('schedule grid');
  });
});
