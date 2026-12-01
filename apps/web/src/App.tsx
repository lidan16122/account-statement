import { PrimeReactProvider } from 'primereact/api';
import { AppErrorBoundary } from './components/common/AppErrorBoundary.tsx';
import { ReportPage } from './pages/ReportPage.tsx';

const PRIME_REACT_OPTIONS = { ripple: false };

/** Composition root: the UI kit provider, the error boundary and the single page. */
export function App() {
  return (
    <PrimeReactProvider value={PRIME_REACT_OPTIONS}>
      <AppErrorBoundary>
        <ReportPage />
      </AppErrorBoundary>
    </PrimeReactProvider>
  );
}
