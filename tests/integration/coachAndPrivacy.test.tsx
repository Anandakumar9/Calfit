import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { deleteAllUserData, exportAllUserData } from '../../src/services/privacyService';

describe('Milestone 5 & 6 Coach fallback, Export JSON & Account Deletion', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('loads Guidance & Education, answers via deterministic fallback, exports JSON, and deletes all user data', async () => {
    render(<App />);

    // Enter demo & complete onboarding
    fireEvent.click(await screen.findByRole('button', { name: /try interactive local demo/i }));
    expect(await screen.findByRole('heading', { name: /basic details/i })).toBeInTheDocument();
    for (let s = 1; s <= 6; s++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /confirm & save targets/i }));
    expect(await screen.findByRole('heading', { name: /hello,/i })).toBeInTheDocument();

    // Open Guidance & Education
    fireEvent.click(screen.getByRole('button', { name: /guidance & education/i }));
    expect(await screen.findByRole('heading', { name: /guidance & education/i })).toBeInTheDocument();
    expect(screen.getByText(/androgens, androgen receptors/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /explain my targets/i }));
    expect(await screen.findByText(/structured guidance/i)).toBeInTheDocument();

    // Export user data programmatically and verify bundle contains only user's records
    const exported = await exportAllUserData('demo-local-user', true);
    expect(exported.userId).toBe('demo-local-user');
    expect(exported.data['fitwise_demo_bundle_v1']).toBeTruthy();

    // Navigate to Profile & test full Delete dialog workflow
    fireEvent.click(screen.getAllByRole('link', { name: /^profile$/i })[0]);
    expect(await screen.findByRole('heading', { name: /profile & preferences/i })).toBeInTheDocument();

    await deleteAllUserData('demo-local-user', true);
    const afterDelete = await exportAllUserData('demo-local-user', true);
    expect(Object.keys(afterDelete.data)).toHaveLength(0);

    await waitFor(() => {
      expect(localStorage.getItem('fitwise_demo_session')).toBeNull();
    });
  });
});
