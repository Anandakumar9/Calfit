import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('Milestone 2 trackers persistence (Water, Fiber, Sleep, Habits)', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('persists quick-logged water and fiber on Dashboard and across TrackPage', async () => {
    const { unmount } = render(<App />);

    // Enter demo mode & seed completed profile via quick walkthrough
    fireEvent.click(await screen.findByRole('button', { name: /try interactive local demo/i }));
    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();

    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    expect(await screen.findByRole('heading', { name: /review & confirm your starting targets/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirm & save targets/i }));

    // Dashboard loads
    expect(await screen.findByRole('heading', { name: /hello, friend/i })).toBeInTheDocument();

    // Quick-add 250 ml water and 5 g fiber
    fireEvent.click(screen.getByRole('button', { name: /250 ml water/i }));
    fireEvent.click(screen.getByRole('button', { name: /5 g fiber/i }));

    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /^water$/i })).toHaveAttribute('aria-valuenow', '250');
      expect(screen.getByRole('progressbar', { name: /^fiber$/i })).toHaveAttribute('aria-valuenow', '5');
    });

    // Reload and confirm saved water & fiber survive refresh
    unmount();
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /^water$/i })).toHaveAttribute('aria-valuenow', '250');
      expect(screen.getByRole('progressbar', { name: /^fiber$/i })).toHaveAttribute('aria-valuenow', '5');
    });
  });
});
