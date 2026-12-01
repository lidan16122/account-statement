import { Message } from 'primereact/message';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { appText } from '../../i18n/i18n.he.ts';

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly hasFailed: boolean;
}

/**
 * Catches render-time failures so the user sees a message instead of a blank page.
 * A class because React only supports error boundaries as class components.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasFailed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('render failed', error.name, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.hasFailed) {
      return <Message severity="error" text={appText.unexpectedError} className="m-4" />;
    }
    return this.props.children;
  }
}
