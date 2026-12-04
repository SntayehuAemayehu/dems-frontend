import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { NumberTicker } from './MotionPrimitives';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('NumberTicker', () => {
  it('updates when its value loads after the ticker mounts', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const requestFrame = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(performance.now() + 1200);
      return 1;
    });
    const cancelFrame = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    act(() => {
      root.render(<NumberTicker value={0} decimals={2} />);
    });
    act(() => {
      root.render(<NumberTicker value={2.5} decimals={2} />);
    });

    expect(container.textContent).toBe('2.50');
    act(() => root.unmount());
    container.remove();
    requestFrame.mockRestore();
    cancelFrame.mockRestore();
  });
});
