import { redirect } from 'next/navigation';

import { loginAction } from './actions';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminLoginHelp, getSuperAdminSession } from '@/lib/super-admin-auth';

const errorMessages: Record<string, string> = {
  'invalid-form': 'Use a valid staff email address and password to continue.',
  'invalid-credentials': 'Those staff credentials were not accepted by the storefront gateway.',
  'forbidden-surface':
    'This staff account can sign in, but it is not allowed into the super-admin surface.',
  'gateway-unreachable': 'The storefront admin gateway could not be reached from super-admin.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    email?: string;
  }>;
}) {
  let session = null;
  let gatewayWarning: string | null = null;

  try {
    session = await getSuperAdminSession();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      gatewayWarning = error.message;
    } else {
      throw error;
    }
  }

  if (session) {
    redirect('/dashboard');
  }

  const params = await searchParams;
  const help = getSuperAdminLoginHelp();
  const errorMessage = params.error ? errorMessages[params.error] : null;

  return (
    <main className="login-shell">
      <section className="login-poster">
        <span className="poster-badge">Protected Control Surface</span>
        <h1>SeaLand Ops is reserved for SeaLand storefront operators.</h1>
        <p>
          This surface now uses the same staff credentials as storefront admin. Sign in to open the
          dedicated internal operating system for tours, homepage, media, bookings, and audit-safe
          publish decisions.
        </p>

        <div className="login-support-grid">
          <div className="login-support-panel">
            <span>Staff identity</span>
            <strong>Staff auth is issued by storefront</strong>
            <ul className="support-list">
              <li>Gateway: {help.gatewayOrigin}</li>
              <li>Cookie: stored on this control-surface domain</li>
              <li>Allowed roles: {help.allowedRoles.join(', ')}</li>
            </ul>
          </div>

          <div className="login-support-panel">
            <span>Next routes</span>
            <strong>What this scaffold now includes</strong>
            <ul className="support-list">
              <li>Protected shell on storefront-issued staff auth</li>
              <li>Dashboard, tours, homepage, media, and audit route structure</li>
              <li>Tour catalog wired to the real admin gateway</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-head">
          <span className="eyebrow">Sign In</span>
          <h2>Enter SeaLand Ops</h2>
          <p>Use the same staff account that signs into the storefront admin.</p>
        </div>

        <form action={loginAction} className="login-form">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              defaultValue={params.email ?? ''}
              placeholder="staff@sealand.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              placeholder="Storefront staff password"
              required
            />
          </label>

          {errorMessage ? (
            <p className="form-alert" role="alert">
              {errorMessage}
            </p>
          ) : null}

          {gatewayWarning ? <p className="field-hint">Gateway warning: {gatewayWarning}</p> : null}

          <button type="submit" className="login-submit">
            Continue to control shell
          </button>
        </form>

        <p className="login-footnote">
          Operator admin stays in storefront. This surface reuses the same staff identity but keeps
          the operating-system responsibilities separate.
        </p>
        <span className="login-footnote">
          When storefront and super-admin use different domains, sign-in and sign-out are managed
          per surface.
        </span>
      </section>
    </main>
  );
}
