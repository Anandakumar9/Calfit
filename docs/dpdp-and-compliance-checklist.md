# DPDP Act 2023, Global Privacy & OAuth Compliance Checklist

**Last updated:** 2026-11-30  
**Target Frameworks:** India Digital Personal Data Protection (DPDP) Act 2023, GDPR-aligned Data Principal Rights, Google OAuth API Services User Data Policy, OWASP ASVS.

> **Disclaimer:** This document summarises engineering controls implemented in Fitwise. It is **not** formal legal advice; have a qualified privacy lawyer review the Privacy Policy, Terms, and Grievance Officer details before public launch.

## 1. DPDP Act 2023 Engineering Controls Implemented
- **Itemized Notice & Explicit Consent (Section 5 & 6):** Sign-up and onboarding show a clear plain-English notice explaining what personal/wellness data is collected, why, and store `consent_version` + `consent_given_at` in `public.profiles`.
- **Purpose Limitation & Data Minimisation (Section 4 & 6):** Fitwise collects only fields needed to estimate targets and personalise meals/workouts. Sensitive check-in notes and reproductive-health flags are optional and can be skipped.
- **Right to Access & Data Portability (Section 11):** Profile → **Export my data (JSON)** exports all user-owned records across all 17 tables.
- **Right to Correction & Updating (Section 12):** Users can edit their Display Name, Profile, Allergens, and Targets anytime.
- **Right to Erasure / Withdrawal of Consent (Section 12):** Profile → **Delete my account & all data** removes all personal rows across Supabase tables, clears local storage, signs out, and invokes `/api/account/delete` (when `SUPABASE_SERVICE_ROLE_KEY` is configured on Cloudflare).
- **Verifiable Age Gate for Minors (Section 9):** Adult plans and calorie deficits are blocked for anyone under 18.
- **Security Safeguards (Section 8(5)):** Row Level Security (`(select auth.uid()) = user_id`) enabled on every user-owned table, HTTPS/TLS, CSP & security headers (`public/_headers`), no secrets in client bundle, zero third-party ad tracking.

## 2. Google / GitHub / Slack OAuth Setup Checklist (Supabase Dashboard)
To activate the free social login buttons in production (at ₹0):
1. **Google Cloud Console:** Create free OAuth 2.0 Web Client credentials (requesting only `openid`, `email`, `profile` scopes), set Authorized Redirect URI to `https://bnwjcxnwaozrencoqtgk.supabase.co/auth/v1/callback`, and paste Client ID & Secret into **Supabase → Authentication → Providers → Google**. Also set your public Privacy Policy URL (`https://your-app.pages.dev/legal`) on the Google OAuth consent screen.
2. **GitHub Developer Settings:** Create a free OAuth App with callback `https://bnwjcxnwaozrencoqtgk.supabase.co/auth/v1/callback` and enable **GitHub** in Supabase Auth Providers.
3. **Slack API:** Create a free Slack App with OAuth Redirect URL `https://bnwjcxnwaozrencoqtgk.supabase.co/auth/v1/callback` (`openid`, `email`, `profile` scopes) and enable **Slack (OIDC)** in Supabase Auth Providers.

## 3. Items Requiring Legal / Operational Completion Before Public Launch
- Replace the Grievance Officer placeholder email/address in [LegalPage.tsx](file:///c:/Users/anand/OneDrive/Desktop/calfit/src/pages/LegalPage.tsx) with your official registered entity contact.
- Confirm retention periods (e.g., inactive account deletion policy) with legal counsel.
- Add `SUPABASE_SERVICE_ROLE_KEY` in Cloudflare Pages secrets so server-side `auth.users` deletion completes alongside table deletion.
