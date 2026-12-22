import { useContext } from 'react';
import { UIContext } from '../context/uiContext.js';

export function useUI() {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
}
