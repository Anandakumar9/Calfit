import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('Milestone 3 food logging & dashboard calorie/fiber aggregation', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'calfit_test_session',
      JSON.stringify({ id: 'demo-local-user', email: 'test@calfit.local' })
    );
    window.history.pushState({}, '', '/dashboard');
  });

  it('parses "2 bread 1 spoon peanut butter", logs it, and updates Dashboard calories & fiber', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));

    // Open Food Logger from Dashboard
    const logMealBtn = await screen.findByRole('button', { name: /log meal/i });
    fireEvent.click(logMealBtn);

    expect(await screen.findByRole('heading', { name: /quick type a meal/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/describe what you ate/i), {
      target: { value: '2 bread 1 spoon peanut butter' },
    });
    fireEvent.click(screen.getByRole('button', { name: /parse & preview/i }));

    expect(await screen.findByRole('button', { name: /confirm & log to breakfast/i })).toBeInTheDocument();
    expect(screen.getAllByText(/whole wheat bread/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/unsweetened peanut butter/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /confirm & log to breakfast/i }));

    await waitFor(() => {
      expect(screen.getByText(/logged 2 item\(s\) to breakfast/i)).toBeInTheDocument();
    });

    // Navigate back Home and confirm Calories = 247 (152 + 95) and Fiber = 5.1 (4.0 + 1.1)
    fireEvent.click(screen.getAllByRole('link', { name: /^home$/i })[0]);

    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /^calories$/i })).toHaveAttribute('aria-valuenow', '247');
      expect(screen.getByRole('progressbar', { name: /^fiber$/i })).toHaveAttribute('aria-valuenow', '5.1');
    });
  });
});
