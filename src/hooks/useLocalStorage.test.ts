import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('returns initialValue when localStorage key is absent', () => {
  const { result } = renderHook(() => useLocalStorage('test_key', ['a']));

  expect(result.current[0]).toEqual(['a']);
});

test('hydrates existing JSON value from localStorage on mount', () => {
  window.localStorage.setItem('test_key', JSON.stringify(['saved']));
  const { result } = renderHook(() => useLocalStorage('test_key', ['a']));

  expect(result.current[0]).toEqual(['saved']);
});

test('persists direct and functional updates to localStorage', () => {
  const { result } = renderHook(() => useLocalStorage('count_key', 1));

  act(() => {
    result.current[1](5);
  });
  expect(window.localStorage.getItem('count_key')).toBe('5');

  act(() => {
    result.current[1]((prev) => prev + 2);
  });
  expect(result.current[0]).toBe(7);
  expect(window.localStorage.getItem('count_key')).toBe('7');
});

test('falls back to initialValue when stored JSON is corrupt', () => {
  window.localStorage.setItem('corrupt_key', '{not-valid-json');
  const { result } = renderHook(() => useLocalStorage('corrupt_key', { ok: true }));

  expect(result.current[0]).toEqual({ ok: true });
});

test('handles localStorage write errors gracefully without throwing', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Quota exceeded', 'QuotaExceededError');
  });

  const { result } = renderHook(() => useLocalStorage('quota_key', 'init'));

  act(() => {
    result.current[1]('updated');
  });

  expect(result.current[0]).toBe('updated');
});
