-- InNeed Marketplace - Supabase Security Hardening Migration
-- Date: 2026-12-18
-- Project: teqibvbjmlkgkgvuxfvm
--
-- Review in Supabase Dashboard -> SQL Editor before running.
-- Note: Disabling `pg_graphql` under Database -> Extensions clears all
-- 12 GraphQL-related security linter warnings if GraphQL isn't used.

-- 1. Restrict direct execution of internal trigger functions
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_help_request_offer_count() FROM PUBLIC, anon, authenticated;

-- 2. Harden function execution context and search_path
ALTER FUNCTION public.handle_updated_at() SECURITY INVOKER;
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.sync_help_request_offer_count() SET search_path = public;
ALTER FUNCTION public.increment_request_views(uuid) SET search_path = public;

-- 3. Tighten anonymous (`anon`) table privileges to match RLS intent
REVOKE SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.analytics_events FROM anon;
REVOKE ALL ON TABLE public.messages FROM anon;
REVOKE ALL ON TABLE public.offers FROM anon;
REVOKE ALL ON TABLE public.payments FROM anon;
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.help_requests FROM anon;
