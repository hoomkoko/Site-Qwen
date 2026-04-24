# Google OAuth Implementation Plan

## Purpose

Add Google sign-in to SeaLand Trip without weakening the existing authentication model, booking ownership, or account recovery flows.

The preferred approach is a scoped custom OAuth integration that fits the current app instead of replacing the auth stack with a large framework migration.

## Scope

Affected areas:

- storefront login and registration flows
- user account model
- session creation
- profile account linking
- auth API routes
- CSP and CSRF configuration
- tests for account creation, linking, and login

Out of scope:

- Super-admin staff SSO
- Replacing existing password login
- Social login providers beyond Google
- Full Auth.js or NextAuth migration

## Current Baseline

The storefront already has:

- custom auth helpers
- email/password registration and login
- password reset and email verification
- user sessions
- profile routes
- CSRF protection with explicit route exemptions

The integration must preserve these behaviors.

## Architecture Decision

Decision: implement custom Google OAuth.

Rationale:

- The app already has custom auth and session logic.
- A full Auth.js migration would touch more code than needed.
- Custom OAuth keeps the blast radius smaller.
- Account linking rules can be made SeaLand-specific.

## Google Cloud Setup

Tasks:

- Create or select the Google Cloud project.
- Configure OAuth consent screen.
- Add production domain.
- Add authorized redirect URI:

```text
https://sealandtrip.com/api/auth/google/callback
```

- Add local development redirect URI:

```text
http://localhost:3000/api/auth/google/callback
```

Required environment variables:

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_OAUTH_REDIRECT_URI=https://sealandtrip.com/api/auth/google/callback
```

Acceptance:

- Google project is in the correct organization/account.
- Consent screen uses SeaLand branding.
- Redirect URIs match deployment domains exactly.

## Data Model

Add an `Account` model for external identity providers.

Recommended shape:

```prisma
model Account {
  id                String   @id @default(cuid())
  userId            String
  provider          String
  providerAccountId String
  email             String?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@index([userId])
  @@index([email])
}
```

Implementation tasks:

- Add the model to Prisma schema.
- Add migration.
- Add tests around uniqueness and linking behavior.

Acceptance:

- One Google identity maps to one SeaLand user.
- A SeaLand user can link a Google account.
- Duplicate provider identities cannot be created.

## Backend Flow

### Start Route

Create:

```text
GET /api/auth/google
```

Responsibilities:

- Generate state.
- Store state in a secure, short-lived, HTTP-only cookie.
- Redirect to Google's OAuth authorization URL.
- Request only required scopes: `openid email profile`.

### Callback Route

Create:

```text
GET /api/auth/google/callback
```

Responsibilities:

- Validate state.
- Exchange code for tokens.
- Verify ID token.
- Extract Google subject, email, name, and avatar.
- Find existing `Account`.
- If no account exists, link to an existing verified email user when safe.
- Otherwise create a new user.
- Create the normal SeaLand session.
- Redirect to the intended destination.

Security rules:

- Never trust the email unless Google marks it verified.
- Never link to an existing user if the email is unverified.
- Never expose tokens to the browser.
- Do not store access tokens unless a future feature requires Google API access.

## Account Linking

Add profile support for linking and unlinking Google.

Rules:

- A logged-in user can link Google after completing OAuth.
- A user cannot unlink their only login method unless they set a password first.
- Linking must log an audit event where audit logging exists.

Acceptance:

- Users can see whether Google is linked.
- Linking and unlinking have clear success and error states.
- Booking history remains attached to the SeaLand user account.

## Frontend Integration

Tasks:

- Add a "Continue with Google" button to login.
- Add the same option to registration where appropriate.
- Add account linking controls to profile.
- Add clear error handling for denied consent, state mismatch, existing linked account, and email conflicts.
- Preserve current email/password flows.

UX rules:

- Google login should be a secondary auth option, not the only path.
- Error copy should be short and operational.
- Loading and disabled states must exist.

## Security Requirements

- State validation is mandatory.
- OAuth cookies must be HTTP-only, secure in production, same-site compatible with the flow.
- Callback route must be explicitly reviewed against CSRF policy.
- CSP must allow only the Google endpoints needed for the flow.
- Session creation must reuse existing secure session behavior.
- Failed login attempts should be logged without leaking tokens.

## Testing

Unit tests:

- state generation and validation
- ID token verification wrapper
- account lookup and linking rules
- existing user merge rules

Integration tests:

- new Google user creates a SeaLand account
- existing linked account logs in
- verified matching email links safely
- unverified email does not auto-link
- duplicate provider account is rejected

E2E tests:

- login page shows Google option
- OAuth callback handles success
- OAuth callback handles error
- profile linked account state renders correctly

Manual tests:

- local OAuth callback
- production OAuth callback
- denied consent
- repeated login
- password login still works

## Rollout

1. Add schema and migration.
2. Add backend helpers and API routes behind environment availability.
3. Add frontend button and profile controls.
4. Add tests.
5. Configure Google Cloud credentials in staging.
6. Verify end-to-end in staging.
7. Add production credentials.
8. Release.
9. Monitor login errors.

## Rollback

- Hide Google login button if production issues occur.
- Keep password login available.
- Keep `Account` data; do not delete linked accounts during rollback.
- Disable Google routes only if they create a security issue.

## Done Criteria

- Google login works for new and existing users.
- Password login still works.
- Sessions remain secure.
- Account linking is safe and reversible.
- Tests cover success and failure paths.
- Production credentials are configured outside the repository.
