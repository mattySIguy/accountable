import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Charts measure their box with ResizeObserver, which the test browser doesn't have.
class NoResize {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', NoResize);

afterEach(() => {
  cleanup();
});
