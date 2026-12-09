import { render, screen } from '@testing-library/react';
import HarmonyTagline, { taglines } from './harmonyTagline';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HarmonyTagline', () => {
  it('shows the first tagline when Math.random returns 0', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);

    render(<HarmonyTagline />);

    expect(screen.getByText(taglines[0])).toBeInTheDocument();
  });

  it('shows the last tagline when Math.random is just below 1', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999);

    render(<HarmonyTagline />);

    expect(screen.getByText(taglines[taglines.length - 1])).toBeInTheDocument();
  });
});
