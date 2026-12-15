-- Kinetosphere emergency NULL-authorization hotfix.
-- REVIEW ONLY. Do not run on live Supabase without separate authorization.
-- Scope: replace precisely TWO shared boolean helper definitions.
-- No RLS policy, grant, invitation, media, entitlement, or table modification.
--
-- Transactional deployment. An unexpected current definition fails before changes.
BEGIN;

DO $guard$
DECLARE
  v_admin text;
  v_cap text;
BEGIN
  SELECT pg_get_functiondef('public.is_platform_admin()'::regprocedure) INTO v_admin;
  SELECT pg_get_functiondef('public.provider_has_capability(uuid,text)'::regprocedure) INTO v_cap;
  IF position('select coalesce(((auth.jwt()' IN v_admin) = 0
     OR position('or (auth.jwt()' IN v_admin) = 0
     OR position('select public.is_platform_admin()' IN v_cap) = 0
     OR position('case public.current_provider_role' IN v_cap) = 0
  THEN
    RAISE EXCEPTION 'ABORT: live authorization helpers differ from audited baseline; review before patch';
  END IF;
END;
$guard$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT auth.uid() IS NOT NULL AND coalesce(
    coalesce(((auth.jwt() -> 'app_metadata' ->> 'admin')::boolean), false)
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$function$;

CREATE OR REPLACE FUNCTION public.provider_has_capability(
  p_provider_id uuid, p_capability text
)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT coalesce(
    public.is_platform_admin()
    OR CASE public.current_provider_role(p_provider_id)
      WHEN 'owner' THEN p_capability IN ('storefront:edit','media:edit','analytics:view','members:view','members:manage','content:edit')
      WHEN 'admin' THEN p_capability IN ('storefront:edit','media:edit','analytics:view','members:view','content:edit')
      WHEN 'editor' THEN p_capability IN ('storefront:edit','media:edit','content:edit')
      WHEN 'analyst' THEN p_capability IN ('analytics:view')
      ELSE false
    END,
    false
  );
$function$;

-- In the same transaction, inspect only the two modified definitions and
-- existing authorization semantics. Role-specific synthetic-user tests must
-- already have been completed against this EXACT two-function patch.
-- Existing EXECUTE privileges and ownership are intentionally unchanged.
COMMIT;
