import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { setAppLanguage } from '../i18n';
import { localDemoStore } from '../services/firebaseService';

describe('Language Switcher, Accessibility & SOS Form Components', () => {
  beforeEach(async () => {
    localDemoStore.resetDemo();
    window.localStorage.clear();
    await setAppLanguage('en');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Demo offline'));
  });

  it('switches UI between English, Hindi, and Tamil and persists to localStorage and html[lang]', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Humanity Links Together Through Every Storm/i);

    await user.click(screen.getByTestId('lang-btn-hi'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('hi');
      expect(window.localStorage.getItem('resqchain_lang')).toBe('hi');
      expect(screen.getByText(/हर तूफ़ान में मानवता एक साथ जुड़ती है/i)).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('lang-btn-ta'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ta');
      expect(window.localStorage.getItem('resqchain_lang')).toBe('ta');
      expect(screen.getByText(/ஒவ்வொரு புயலிலும் மனிதநேயம் கைகோர்க்கிறது/i)).toBeInTheDocument();
    });
  });

  it('exposes semantic landmarks, skip link, and screen-reader delivery list toggle', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Primary sections/i })).toBeInTheDocument();
    expect(screen.getByText(/Skip to main content/i)).toHaveAttribute('href', '#main-content');

    const listToggle = await screen.findByRole('button', {
      name: /Screen-Reader Delivery List/i
    });
    await user.click(listToggle);

    expect(screen.getByText(/Accessible Corridor & Fleet Summary/i)).toBeInTheDocument();
  });

  it('validates SOS request form and applies quick scenario presets', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sosButtons = await screen.findAllByRole('button', {
      name: /Emergency SOS \/ Request Help/i
    });
    await user.click(sosButtons[0]);

    const presetBtn = await screen.findByRole('button', {
      name: /80 Medicine Packs · Adyar/i
    });
    await user.click(presetBtn);

    const quantityInput = screen.getByLabelText(/Quantity Needed/i) as HTMLInputElement;
    expect(quantityInput.value).toBe('80');

    const requesterInput = screen.getByLabelText(/Coordinator \/ Community Name/i);
    await user.clear(requesterInput);
    await user.type(requesterInput, 'X');

    const submitBtn = screen.getByRole('button', { name: /Dispatch Swarm/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});
