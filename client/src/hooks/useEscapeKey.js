import { useEffect } from 'react';

/**
 * Triggers a callback when the Escape key is pressed while active.
 */
export function useEscapeKey(isActive, onEscape) {
  useEffect(() => {
    if (!isActive) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onEscape();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, onEscape]);
}
