-- Milestone 7: DPDP Act 2023 Explicit Consent Timestamp & Policy Version

alter table public.profiles
  add column if not exists consent_version text,
  add column if not exists consent_given_at timestamptz;
