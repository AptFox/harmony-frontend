import { act, renderHook } from '@testing-library/react';
import { useMinimumLoading } from './useMinimumLoading';

describe('useMinimumLoading', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns false immediately when not loading on mount', () => {
    const { result } = renderHook(() => useMinimumLoading(false, 2000));

    expect(result.current).toBe(false);
  });

  it('stays true until the minimum has elapsed when loading finishes early', () => {
    const { result, rerender } = renderHook(
      ({ isLoading }) => useMinimumLoading(isLoading, 2000),
      { initialProps: { isLoading: true } }
    );
    expect(result.current).toBe(true);

    act(() => jest.advanceTimersByTime(500));
    rerender({ isLoading: false });
    expect(result.current).toBe(true);

    act(() => jest.advanceTimersByTime(1499));
    expect(result.current).toBe(true);

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(false);
  });

  it('returns false as soon as loading finishes after the minimum', () => {
    const { result, rerender } = renderHook(
      ({ isLoading }) => useMinimumLoading(isLoading, 2000),
      { initialProps: { isLoading: true } }
    );

    act(() => jest.advanceTimersByTime(3000));
    expect(result.current).toBe(true);

    rerender({ isLoading: false });
    expect(result.current).toBe(false);
  });

  it('applies the minimum again when a new loading period starts', () => {
    const { result, rerender } = renderHook(
      ({ isLoading }) => useMinimumLoading(isLoading, 2000),
      { initialProps: { isLoading: false } }
    );
    expect(result.current).toBe(false);

    rerender({ isLoading: true });
    expect(result.current).toBe(true);

    act(() => jest.advanceTimersByTime(100));
    rerender({ isLoading: false });
    expect(result.current).toBe(true);

    act(() => jest.advanceTimersByTime(1900));
    expect(result.current).toBe(false);
  });

  it('clears the pending timer on unmount', () => {
    const { rerender, unmount } = renderHook(
      ({ isLoading }) => useMinimumLoading(isLoading, 2000),
      { initialProps: { isLoading: true } }
    );
    rerender({ isLoading: false });
    expect(jest.getTimerCount()).toBe(1);

    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
