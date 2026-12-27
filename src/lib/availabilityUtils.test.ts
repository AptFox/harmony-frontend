import { Temporal } from '@js-temporal/polyfill';
import {
  createHoursInDayArray,
  formatWeekRange,
  getEndHourForStart,
  getPossibleEndTimes,
  getPossibleStartTimes,
} from './availabilityUtils';

const hoursInDay = createHoursInDayArray();

describe('formatWeekRange', () => {
  it('names the first and last day of the week', () => {
    const monday = Temporal.ZonedDateTime.from('2027-01-04T00:00[Asia/Tokyo]');

    expect(formatWeekRange(monday, 'en-US')).toMatch(/^Jan 4\s–\s10$/);
  });

  it('names both months when the week crosses a month', () => {
    const monday = Temporal.ZonedDateTime.from(
      '2027-03-29T00:00[America/Los_Angeles]'
    );

    expect(formatWeekRange(monday, 'en-US')).toMatch(/^Mar 29\s–\sApr 4$/);
  });
});

describe('getEndHourForStart', () => {
  it('keeps the end hour when it is still after the start hour', () => {
    expect(getEndHourForStart(18, 22)).toBe(22);
    expect(getEndHourForStart(0, 24)).toBe(24);
  });

  it('moves the end hour to one hour after the start when they are equal', () => {
    expect(getEndHourForStart(22, 22)).toBe(23);
  });

  it('moves the end hour to one hour after the start when the start passes it', () => {
    expect(getEndHourForStart(20, 18)).toBe(21);
  });

  it('moves the end hour to end of day when starting at 11p', () => {
    expect(getEndHourForStart(23, 20)).toBe(24);
  });
});

describe('getPossibleStartTimes', () => {
  it('returns every hour except end of day', () => {
    const startHours = getPossibleStartTimes(hoursInDay).map((h) => h.hour);
    expect(startHours).toHaveLength(24);
    expect(startHours).not.toContain(24);
  });
});

describe('getPossibleEndTimes', () => {
  it('returns only the hours after the start hour', () => {
    const endHours = getPossibleEndTimes('20', hoursInDay).map((h) => h.hour);
    expect(endHours).toEqual([21, 22, 23, 24]);
  });

  it('always leaves at least end of day for the latest start hour', () => {
    const endHours = getPossibleEndTimes('23', hoursInDay).map((h) => h.hour);
    expect(endHours).toEqual([24]);
  });
});
