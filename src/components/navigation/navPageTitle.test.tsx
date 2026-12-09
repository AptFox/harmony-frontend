import { render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import { usePathname } from 'next/navigation';
import NavPageTitle from './navPageTitle';

jest.mock('next/navigation');
const usePathnameMock = mocked(usePathname);

describe('NavPageTitle', () => {
  it('names the schedule page', () => {
    usePathnameMock.mockReturnValue('/my-schedule');

    render(<NavPageTitle />);

    expect(
      screen.getByRole('heading', { name: 'My Schedule' })
    ).toBeInTheDocument();
  });

  it('names the team page', () => {
    usePathnameMock.mockReturnValue('/team');

    render(<NavPageTitle />);

    expect(
      screen.getByRole('heading', { name: 'My Team' })
    ).toBeInTheDocument();
  });

  it('renders nothing on pages without a label', () => {
    usePathnameMock.mockReturnValue('/somewhere-else');

    render(<NavPageTitle />);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
