import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function ThrowOnRender({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated render crash');
  }
  return <p>Healthy dashboard content</p>;
}

afterEach(() => {
  vi.restoreAllMocks();
});

test('renders children normally when no error occurs', () => {
  render(
    <ErrorBoundary>
      <ThrowOnRender shouldThrow={false} />
    </ErrorBoundary>,
  );

  expect(screen.getByText('Healthy dashboard content')).toBeInTheDocument();
});

test('catches child render error, logs it, and recovers on Try again', async () => {
  const user = userEvent.setup();
  const onReset = vi.fn();
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

  const { rerender } = render(
    <ErrorBoundary onReset={onReset}>
      <ThrowOnRender shouldThrow />
    </ErrorBoundary>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  expect(errorSpy).toHaveBeenCalled();

  rerender(
    <ErrorBoundary onReset={onReset}>
      <ThrowOnRender shouldThrow={false} />
    </ErrorBoundary>,
  );

  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onReset).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Healthy dashboard content')).toBeInTheDocument();
});
