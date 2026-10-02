COMMENT ON FUNCTION public.has_role(uuid, public.app_role) IS
'RLS helper. SECURITY DEFINER so it can read user_roles without re-entering user_roles RLS (prevents infinite recursion). Safe: read-only, STABLE, fixed search_path, returns only a boolean for the given user/role, never exposes rows. EXECUTE allowlist: authenticated, service_role.';
COMMENT ON FUNCTION public.handle_new_user() IS 'Trigger-only. EXECUTE allowlist: service_role (none for anon/authenticated).';

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.audit_security_definer_privileges()
RETURNS TABLE(function_name text, anon_can_execute boolean, authenticated_can_execute boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  SELECT p.proname::text,
         has_function_privilege('anon', p.oid, 'EXECUTE'),
         has_function_privilege('authenticated', p.oid, 'EXECUTE')
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.prosecdef
  ORDER BY 1
$$;
REVOKE EXECUTE ON FUNCTION public.audit_security_definer_privileges() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.audit_security_definer_privileges() TO anon, authenticated, service_role;