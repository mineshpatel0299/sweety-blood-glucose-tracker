// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { ReadingForm } from './ReadingForm';
afterEach(cleanup);
const props = { today: '2026-10-15', onSubmit: vi.fn(), onCancel: vi.fn() };
describe('Reading form', () => {
  it('shows required value feedback without sending a request', async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm {...props} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('rejects decimal values', async () => {
    render(<ReadingForm {...props} />);
    await userEvent.type(screen.getByLabelText(/Glucose value/), '120.5');
    await userEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent('whole number');
  });
  it('submits the selected slot and value', async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm {...props} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/Glucose value/), '125');
    await userEvent.click(screen.getByLabelText('After lunch'));
    await userEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(onSubmit).toHaveBeenCalledWith({
      date: '2026-10-15',
      slot: 'after_lunch',
      value: '125',
    });
  });
  it('keeps entered data when the server returns a conflict', async () => {
    render(
      <ReadingForm
        {...props}
        onSubmit={vi
          .fn()
          .mockRejectedValue(new Error('You already have an After lunch reading for this date.'))}
      />,
    );
    await userEvent.type(screen.getByLabelText(/Glucose value/), '140');
    await userEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already have');
    expect(screen.getByLabelText(/Glucose value/)).toHaveValue(140);
  });
});
