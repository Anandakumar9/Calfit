import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('Center AI Companion greeting, breakfast recipe & logging flow', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('greets user by name, suggests egg-milk pan toast for breakfast ingredients, and logs them', async () => {
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /try interactive local demo/i }));
    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/preferred name/i), { target: { value: 'Anand' } });
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));
    expect(await screen.findByRole('heading', { name: /hello, anand/i })).toBeInTheDocument();

    // Open center AI Avatar
    const aiButtons = screen.getAllByRole('button', { name: /open fitwise ai avatar/i });
    fireEvent.click(aiButtons[0]);

    expect(
      await screen.findByText(/hi anand, what's going on\? how are you\?/i)
    ).toBeInTheDocument();

    // Submit breakfast ingredient prompt
    const input = screen.getByLabelText(/ask fitwise ai assistant/i);
    fireEvent.change(input, {
      target: {
        value: 'I want to make breakfast. I had these items: brown bread, two eggs, and some milk',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/quick protein pan-toast/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /log ingredients/i }));

    await waitFor(() => {
      expect(screen.getByText(/logged \d+ item\(s\) to today's food log/i)).toBeInTheDocument();
    });
  });
});
