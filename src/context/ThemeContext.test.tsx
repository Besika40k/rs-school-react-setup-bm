import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeContext';

function ThemeConsumer() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span>Active theme: {theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle theme
      </button>
    </div>
  );
}

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ThemeProvider initialization', () => {
  it('prefers stored localStorage value over prefers-color-scheme', () => {
    localStorage.setItem('theme', 'light');
    stubMatchMedia(true);

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByText('Active theme: light')).toBeInTheDocument();
  });

  it('ignores invalid stored value and falls back to prefers-color-scheme', () => {
    localStorage.setItem('theme', 'purple');
    stubMatchMedia(true);

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('defaults to light when prefers-color-scheme is light or unavailable', () => {
    stubMatchMedia(false);
    const { unmount } = render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBe('light');
    unmount();

    vi.stubGlobal('matchMedia', null);
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('ThemeProvider toggling and guard', () => {
  it('updates data-theme and persists toggles to localStorage', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(document.documentElement.dataset.theme).toBe('light');
    await user.click(screen.getByRole('button', { name: /toggle theme/iu }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(screen.getByText('Active theme: dark')).toBeInTheDocument();
  });

  it('throws when useTheme is called outside ThemeProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(vi.fn());

    expect(() => render(<ThemeConsumer />)).toThrow(
      /useTheme must be used within a ThemeProvider/iu,
    );
  });
});
