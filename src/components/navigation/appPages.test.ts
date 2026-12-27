import { getAppPageTabTitle } from './appPages';

describe('getAppPageTabTitle', () => {
  it('names a logged-in page after its nav label', () => {
    expect(getAppPageTabTitle('/my-schedule')).toBe('Harmony | Schedule');
    expect(getAppPageTabTitle('/team')).toBe('Harmony | Team');
  });

  it('falls back to the app name for other paths', () => {
    expect(getAppPageTabTitle('/login')).toBe('Harmony');
  });
});
