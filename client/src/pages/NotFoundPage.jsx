import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const targetPath = isAuthenticated ? '/dashboard' : '/login';
  const targetLabel = isAuthenticated ? 'Back to Dashboard' : 'Go to Sign In';

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand/30 bg-brand/15 text-brand">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>

        <Badge variant="outline">404 • Route Not Found</Badge>

        <h2 className="mt-4 text-xl font-semibold text-ink">Page not found</h2>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          The page you requested does not exist in PennyWise.
        </p>

        <div className="mt-6 flex justify-center">
          <Button as={Link} to={targetPath} leftIcon={ArrowLeft}>
            {targetLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}
