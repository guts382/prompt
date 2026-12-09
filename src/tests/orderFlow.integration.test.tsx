import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { setAppLanguage } from '../i18n';
import { localDemoStore } from '../services/firebaseService';

describe('Order Lifecycle Integration Flow', () => {
  beforeEach(async () => {
    localDemoStore.resetDemo();
    await setAppLanguage('en');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Demo mode test'));
  });

  it('reports a need, dispatches a vehicle via the swarm, and confirms delivery', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Wait for initial dashboard render
    const sosButtons = await screen.findAllByRole('button', {
      name: /Emergency SOS \/ Request Help/i
    });
    await user.click(sosButtons[0]);

    const submitBtn = await screen.findByRole('button', { name: /Dispatch Swarm/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/200 × Water Kits/i)).toBeInTheDocument();
    });

    const confirmButtons = screen.getAllByRole('button', { name: /Confirm Delivery/i });
    expect(confirmButtons.length).toBeGreaterThan(0);

    await user.click(confirmButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Delivery Completed/i)).toBeInTheDocument();
    });
  });
});
