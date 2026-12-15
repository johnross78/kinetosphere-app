# Emergency NULL-authorization hotfix — review package

**Status: NOT DEPLOYED; NOT VERIFIED ON A FULL SUPABASE STACK.**
The file `hotfix.sql` is deliberately outside automatic Supabase migration directories.
Branch: `security/hotfix-null-auth-guards-2026-12-15`, based on `development/step9-mobile-sync-2026-11-12`.

## Why this is urgent

The live Supabase project `soyauzlimhlplgunngxd` was checked read-only on
2026-12-15 and still uses an `is_platform_admin()` expression that can evaluate
to SQL NULL when an authenticated non-admin lacks a role claim.
Because privileged PL/pgSQL RPCs use `IF NOT (...)`, a NULL result can skip
the denial branch. PR #3 reproduced unauthorized provider-invite, member removal
and onboarding operations against reconstructed actual roles/PostgREST.

## Exact change

Replace only `public.is_platform_admin()` and
`public.provider_has_capability(uuid,text)` with strict, non-NULL boolean results.
The first helper explicitly requires `auth.uid() IS NOT NULL` and defaults
missing administrative claims to false; the second defaults missing membership
or capability information to false. Existing authorized roles and capability maps
are retained. Function signatures, SECURITY DEFINER status, search_path, owner,
EXECUTE privileges, and callers remain unchanged.

No RLS policy, table, user data, billing state, provider media, invitation expiry,
Cloudflare asset, native player, or frontend source changes.

This is a *containment hotfix*, NOT the full PR #3 hardening. RPC-level `IS NOT
TRUE` defense-in-depth, unnecessary EXECUTE grants, broad media visibility,
date enforcement, TRUNCATE grants and invitation expiry remain for separate review.

## Before authorizing production

1. Capture the exact live two-function `pg_get_functiondef` output and owner/grant
   metadata privately, including a fingerprint. Confirm no drift from audited SQL.
2. Run `hotfix.sql` on a disposable *production-equivalent* clone using current
   Supabase Auth/JWT claims, including an authenticated user without any admin claims.
   PR #3's 134 recorded reconstructed-database assertions tested a *broader*
   patch; they do **not** individually certify this exact two-function hotfix.
3. Required negative tests: unprivileged free user cannot call
   `create_provider_invite`, `remove_provider_member`,
   `update_provider_member_role`, `revoke_provider_invite`,
   `claim_provider_invite_email`, or
   `review_provider_onboarding_application` for other providers.
   No invocation may mutate records when rejected.
4. Required positive tests: real platform administrator can approve onboarding;
   own provider owner can invite/manage team; editor and provider admin retain
   previously authorized capabilities; anon and absent-claim users fail closed.
5. Verify `is_platform_admin() IS FALSE` and
   `provider_has_capability(...) IS FALSE` for every unauthorized/unknown
   identity, never NULL. Verify JWT refresh/missing claims and role transitions.
6. Capture the before/after definitions and actual-role API test report.
   Only after explicit approval, run as a single transaction using an approved
   deployment method; immediately re-check live definitions and safe
   authorization probes (no unauthorized mutations).
7. Keep a forward-fix and incident response plan. **Do not automatically restore
   the vulnerable original functions as a rollback**.

## Scope and caveats

The guarded SQL checks for distinctive prior function text and aborts if it
does not match. These guards reduce accidental application to an unrelated
version, but are not a substitute for a full definition checksum and review.
The current site could still be vulnerable until an approved live fix is applied.

Sources: live read-only function definitions, verified-schema catalog from PR #3,
and PR #3's reconstructed-role test report (134 assertions passed). No live
database writes were made to prepare this package.
