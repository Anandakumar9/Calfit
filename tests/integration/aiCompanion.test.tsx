import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('Center AI Companion greeting, voice toggle sync, vitamins & meal ideas', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'calfit_test_session',
      JSON.stringify({ id: 'demo-local-user', email: 'test@calfit.local' })
    );
    window.history.pushState({}, '', '/dashboard');
  });

  it('greets user, syncs Voice ON/OFF toggle with Profile Settings, answers vitamins, and suggests meal ideas', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/preferred name/i), { target: { value: 'Anand' } });
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));
    expect(await screen.findByRole('heading', { name: /hello, anand/i })).toBeInTheDocument();

    // Language selector supports English + Indian/global languages
    const langSelects = screen.getAllByLabelText(/app and ai language/i);
    expect(langSelects.length).toBeGreaterThan(0);
    fireEvent.change(langSelects[0], { target: { value: 'te' } });
    expect((langSelects[0] as HTMLSelectElement).value).toBe('te');
    fireEvent.change(langSelects[0], { target: { value: 'en' } });

    // Open center Ginni AI Avatar
    const aiButtons = screen.getAllByRole('button', { name: /open ginni ai avatar/i });
    fireEvent.click(aiButtons[0]);

    expect(
      await screen.findByText(/hi anand, what's going on\? how are you\?/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/qwen 3\.8/i)).not.toBeInTheDocument();
    expect(screen.getByText(/voice-first wellness coach/i)).toBeInTheDocument();

    // Toggle Voice OFF inside chatbot and verify persisted state syncs to Profile Settings
    const voiceSwitch = screen.getByRole('switch');
    expect(voiceSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(voiceSwitch);
    await waitFor(() => {
      expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    });

    // Test general vitamins & protein knowledge
    fireEvent.click(screen.getByRole('button', { name: /vitamins & protein/i }));
    expect(await screen.findByText(/vitamin b12/i)).toBeInTheDocument();

    // Submit breakfast ingredient prompt in secondary text bar
    const input = screen.getByLabelText(/ask ginni ai assistant/i);
    fireEvent.change(input, {
      target: {
        value: 'I want to make breakfast. I had these items: brown bread, two eggs, and some milk',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByText(/quick protein pan-toast/i)).toBeInTheDocument();

    // Close dialog & verify Profile Settings shows AI assistant voice mode unchecked
    fireEvent.click(screen.getByRole('button', { name: /close dialog/i }));
    fireEvent.click(screen.getAllByRole('link', { name: /^profile$/i })[0]);
    const settingsVoiceCheckbox = await screen.findByLabelText(/ai assistant voice mode/i);
    expect(settingsVoiceCheckbox).not.toBeChecked();
  });
});
