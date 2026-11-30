import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('End-to-end Milestone 1 onboarding & dashboard persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'calfit_test_session',
      JSON.stringify({ id: 'demo-local-user', email: 'test@calfit.local' })
    );
    window.history.pushState({}, '', '/dashboard');
  });

  it('completes onboarding, confirms targets, and persists dashboard on reload', async () => {
    const { unmount } = render(<App />);

    // 1. Redirects un-onboarded user to Onboarding Step 1
    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/preferred name/i), { target: { value: 'Asha' } });
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 2: Goal
    expect(await screen.findByRole('heading', { name: /your main goal/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 3: Activity
    expect(await screen.findByRole('heading', { name: /activity & training routine/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 4: Food preferences & hard allergen
    expect(await screen.findByRole('heading', { name: /food preferences & allergies/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /peanuts/i }));
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 5: Sleep & stress
    expect(await screen.findByRole('heading', { name: /sleep & stress rhythm/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 6: Safety screening
    expect(await screen.findByRole('heading', { name: /quick safety check/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 7: Review & confirm targets
    expect(await screen.findByRole('heading', { name: /review & confirm your starting targets/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirm & save targets/i }));

    // 3. Dashboard loads with saved name & allergen exclusion
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /hello, asha/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/peanuts/i)).toBeInTheDocument();

    // 4. Simulate page refresh (unmount & remount at /dashboard)
    unmount();
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /hello, asha/i })).toBeInTheDocument();
  });
});
