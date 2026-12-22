import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import ErrorBoundary from '../common/ErrorBoundary';
import { useUI } from '../../hooks/useUI';

export default function AppLayout() {
  const { compactMode } = useUI();

  return (
    <div className="min-h-screen flex bg-canvas text-ink overflow-x-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header />

        <main
          className={[
            'flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8',
            compactMode ? 'py-4 sm:py-5 space-y-5' : 'py-6 sm:py-8 space-y-6',
          ].join(' ')}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
