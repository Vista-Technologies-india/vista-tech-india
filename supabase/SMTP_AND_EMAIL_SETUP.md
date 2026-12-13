# Vista Technologies — Supabase Auth, Edge Function & Email Setup Guide

## 1. Deploy the `team-management` Edge Function

The Admin Team Management panel uses `supabase/functions/team-management/index.ts` so `SUPABASE_SERVICE_ROLE_KEY` stays strictly server-side.

Run from the `vista-technologies` directory using the Supabase CLI:

```powershell
npx supabase login
npx supabase link --project-ref zfsobicwnaqjhfauiqtm
npx supabase functions deploy team-management --no-verify-jwt
```

> **Note on JWT verification:** `team-management/index.ts` explicitly verifies the caller's Bearer JWT via `adminClient.auth.getUser(token)` and checks `profiles.is_active === true` + `user_roles.role === 'admin'` before executing any operation. Supabase automatically injects `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into the Edge Function runtime.

---

## 2. Optional Safe Database Migration

Review and run `supabase/migrations/20261208_admin_team_policies.sql` in **Supabase Dashboard → SQL Editor**:
- Adds a unique constraint on `(user_id, role)` in `public.user_roles` to guarantee zero duplicate roles.
- Adds additive `SELECT` policies for verified Admins (`public.has_role('admin')`) on `public.profiles` and `public.user_roles`.
- Does **not** drop or alter any existing tables or triggers.

---

## 3. Configure Auth URL Redirects

In **Supabase Dashboard → Authentication → URL Configuration**:

1. **Site URL:** Set to your production URL (or `http://localhost:5173` during local development).
2. **Redirect URLs:** Add all allowed recovery/invite redirect targets:
   - `http://localhost:5173/team-reset-password`
   - `https://<your-production-domain>/team-reset-password`
3. Keep Email enabled for existing password and invitation flows.
4. To enable Google onboarding, apply the Google Editor access migration first. In **Authentication → Sign In / Providers**, enable Google and allow new users to sign up so first-time Google users can create Auth accounts. The Editor request still requires an active administrator's approval.
5. In **URL Configuration**, add the exact `/team-access` return URL for your production frontend and any development frontend that should test Google sign-in.

---

## 4. Custom SMTP Configuration (Official Vista Emails)

Supabase's built-in shared mailer is strictly rate-limited (typically ~2 emails/hour) and meant only for initial testing. For reliable invitation and password recovery delivery:

1. Use a transactional SMTP provider (such as **Resend**, **Brevo**, **Postmark**, or **Zoho Mail / Google Workspace SMTP**).
2. **Domain & Mailbox Requirements:**
   - Do **not** assume a standard `@gmail.com` inbox supports production SMTP sending—free `@gmail.com` addresses trigger DMARC rejections when sent through third-party SMTP relays and have strict Google App Password / daily limits.
   - To send from an official Vista address (e.g., `no-reply@vistatechnologies.in`), verify your domain's **SPF**, **DKIM**, and **DMARC** DNS records with your SMTP provider first.
3. Enter your provider's credentials in **Supabase Dashboard → Project Settings → Authentication → SMTP Settings**:
   - **Enable Custom SMTP:** ON
   - **Sender email:** Your verified Vista sender address (e.g., `no-reply@vistatechnologies.in`)
   - **Sender name:** `Vista Technologies`
   - **Host / Port / Username / Password:** Provided by your transactional email provider (keep credentials exclusively in Supabase Dashboard, never in frontend files).

---

## 5. Apply Vista Branded Email Templates

In **Supabase Dashboard → Authentication → Emails (Templates)**:

1. **Invite user:**
   - Subject: `You're invited to Vista Technologies Team Portal`
   - Body: Paste the contents of `supabase/email-templates/invite-user.html`
2. **Reset password:**
   - Subject: `Reset your Vista Technologies password`
   - Body: Paste the contents of `supabase/email-templates/reset-password.html`
