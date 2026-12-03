import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';

describe('DPDP notice, OAuth sign-in options & inline account updates', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('exposes public DPDP Privacy Notice, branded Google/Slack/GitHub buttons, no Apple/demo logins, and inline display name update', async () => {
    const { unmount } = render(<App />);

    // 1. Landing has NO demo button & public DPDP link is accessible without login
    expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    const legalLink = await screen.findByRole('link', { name: /privacy policy, dpdp consent notice/i });
    fireEvent.click(legalLink);
    expect(await screen.findByRole('heading', { name: /privacy policy, dpdp notice/i })).toBeInTheDocument();
    expect(screen.getByText(/dpdp act, 2023/i)).toBeInTheDocument();

    // 2. Auth screen shows Google, Slack, GitHub branded buttons & NO Apple/demo buttons
    unmount();
    window.history.pushState({}, '', '/auth?mode=signup');
    render(<App />);

    expect(await screen.findByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with slack/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with github/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /apple/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /install calfit app/i })).toBeInTheDocument();

    // Verify Forgot password prompt in Sign in mode validates email first
    fireEvent.click(screen.getByRole('tab', { name: /sign in/i }));
    expect(screen.getByRole('button', { name: /install calfit app/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /forgot password\?/i }));
    expect(await screen.findByText(/enter your account email first/i)).toBeInTheDocument();

    // 3. Seed authenticated test session, complete onboarding, update display name in Profile
    unmount();
    localStorage.setItem(
      'calfit_test_session',
      JSON.stringify({ id: 'demo-local-user', email: 'test@calfit.local' })
    );
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));
    expect(await screen.findByRole('heading', { name: /hello,/i })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /^profile$/i })[0]);
    const nameInput = await screen.findByLabelText(/display name \/ username/i);
    fireEvent.change(nameInput, { target: { value: 'Anand K' } });
    fireEvent.click(screen.getByRole('button', { name: /update name/i }));

    await waitFor(() => {
      expect(screen.getByText(/updated your display name/i)).toBeInTheDocument();
    });

    // Return Home and verify updated display name appears
    fireEvent.click(screen.getAllByRole('link', { name: /^home$/i })[0]);
    expect(await screen.findByRole('heading', { name: /hello, anand k/i })).toBeInTheDocument();
  });
});
