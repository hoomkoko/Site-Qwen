import { ToastProvider } from '@/components/workspace/toast-notification';

export interface AppMainProps {
  children: React.ReactNode;
}

export function AppMain({ children }: AppMainProps) {
  return (
    <main id="main-content" className="control-main-scroll" tabIndex={-1}>
      <ToastProvider>{children}</ToastProvider>
    </main>
  );
}
