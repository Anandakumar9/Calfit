import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('Milestone 4 workout plan, readiness & session logging persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'calfit_test_session',
      JSON.stringify({ id: 'demo-local-user', email: 'test@calfit.local' })
    );
    window.history.pushState({}, '', '/dashboard');
  });

  it('generates weekly workout plan, logs sets with weight, and persists history on reload', async () => {
    const { unmount } = render(<App />);

    expect(
      await screen.findByRole('heading', { name: /basic details/i }, { timeout: 4000 })
    ).toBeInTheDocument();
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));
    expect(await screen.findByRole('heading', { name: /hello,/i })).toBeInTheDocument();

    // Go to Plan -> Workouts
    fireEvent.click(screen.getAllByRole('link', { name: /^plan$/i })[0]);
    fireEvent.click(await screen.findByRole('tab', { name: /workouts/i }));

    const genBtn = await screen.findByRole('button', { name: /generate weekly workout plan/i });
    fireEvent.click(genBtn);

    expect(await screen.findByRole('button', { name: /start & log workout/i })).toBeInTheDocument();
    expect(screen.getByText(/how's the energy today/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve plan/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/draft — review & approve/i)).not.toBeInTheDocument();

    // Open exercise form demo and check voice guide button is present
    const watchBtns = screen.getAllByRole('button', { name: /watch form/i });
    fireEvent.click(watchBtns[0]);
    expect(await screen.findByRole('button', { name: /listen to form guide/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close dialog/i }));

    fireEvent.click(screen.getByRole('button', { name: /start & log workout/i }));

    // Workout logger loads with exercises
    expect(await screen.findByRole('button', { name: /complete & save workout/i })).toBeInTheDocument();

    const firstWeightInput = screen.getAllByLabelText(/set 1 weight/i)[0];
    fireEvent.change(firstWeightInput, { target: { value: '15' } });
    const firstCheckbox = screen.getAllByLabelText(/set 1 completed/i)[0];
    fireEvent.click(firstCheckbox);

    fireEvent.click(screen.getByRole('button', { name: /complete & save workout/i }));

    await waitFor(() => {
      expect(screen.getByText(/saved .* to your training history/i)).toBeInTheDocument();
      expect(screen.getByText('15 kg')).toBeInTheDocument();
    });

    // Reload and confirm PR & session survive
    unmount();
    window.history.pushState({}, '', '/track?tab=workout');
    render(<App />);

    expect(await screen.findByText('15 kg')).toBeInTheDocument();
  });
});
