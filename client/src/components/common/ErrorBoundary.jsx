import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Button from './Button';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="my-6 rounded-2xl border border-danger/40 bg-surface p-6 text-center shadow-card"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/15 text-danger">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ink">Something went wrong</h2>
          <p className="mt-1.5 text-sm text-muted max-w-md mx-auto">
            {this.state.errorMessage}
          </p>
          <div className="mt-5 flex justify-center">
            <Button variant="secondary" leftIcon={RotateCcw} onClick={this.handleReset}>
              Try Rendering Again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
