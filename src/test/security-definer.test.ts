/**
 * Integration checks for SECURITY DEFINER functions.
 * - Allowlist: EXECUTE privileges must match INTENDED exactly.
 * - Trigger-only functions must be rejected via RPC for anon, students and admins.
 * - has_role must not widen access: it returns only a boolean and never rows.
 * Signed-in checks run when TEST_STUDENT_EMAIL/PASSWORD and TEST_ADMIN_EMAIL/PASSWORD are set.
 */
import { describe, it, expect } from "vitest";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const env: Record<string, string> = { ...(process.env as Record<string, string>) };
try {
  for (const line of readFileSync(resolve(__dirname, "../../.env"), "utf8").split("\n")) {
    const m = line.match(/^(\w+)="?([^"]*)"?$/);
    if (m && !env[m[1]]) env[m[1]] = m[2];
  }
} catch { /* no .env */ }

const URL = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const online = !!URL && !!KEY && env.RUN_DB_TESTS === "1";
const d = online ? describe : describe.skip;

// Intended allowlist: function -> { anon, authenticated }
const INTENDED: Record<string, { anon: boolean; authenticated: boolean }> = {
  handle_new_user: { anon: false, authenticated: false },
  has_role: { anon: false, authenticated: true }, // required by RLS policies
};
const TRIGGER_ONLY = ["handle_new_user"];

const client = () => createClient(URL, KEY, { auth: { persistSession: false } });

async function signedIn(email?: string, password?: string) {
  if (!email || !password) return null;
  const c = client();
  const { error } = await c.auth.signInWithPassword({ email, password });
  return error ? null : c;
}

async function expectTriggerOnlyBlocked(c: SupabaseClient) {
  for (const fn of TRIGGER_ONLY) {
    const { error } = await c.rpc(fn as never);
    expect(error, `${fn} must not be callable`).not.toBeNull();
  }
}

d("SECURITY DEFINER privileges", () => {
  it("match the intended allowlist exactly", async () => {
    const { data, error } = await client().rpc("audit_security_definer_privileges" as never);
    expect(error).toBeNull();
    const rows = data as { function_name: string; anon_can_execute: boolean; authenticated_can_execute: boolean }[];
    expect(rows.map((r) => r.function_name).sort()).toEqual(Object.keys(INTENDED).sort());
    for (const r of rows) {
      expect({ anon: r.anon_can_execute, authenticated: r.authenticated_can_execute }, r.function_name)
        .toEqual(INTENDED[r.function_name]);
    }
  });

  it("anon cannot call trigger-only functions", async () => {
    await expectTriggerOnlyBlocked(client());
  });

  it("signed-in student cannot call trigger-only functions; has_role only returns a boolean", async () => {
    const c = await signedIn(env.TEST_STUDENT_EMAIL, env.TEST_STUDENT_PASSWORD);
    if (!c) return;
    await expectTriggerOnlyBlocked(c);
    const { data: { user } } = await c.auth.getUser();
    const { data } = await c.rpc("has_role", { _user_id: user!.id, _role: "admin" });
    expect(data).toBe(false); // no privilege widening
    const { data: roles } = await c.from("user_roles").select("user_id");
    expect((roles ?? []).every((r) => r.user_id === user!.id)).toBe(true);
  });

  it("signed-in admin cannot call trigger-only functions", async () => {
    const c = await signedIn(env.TEST_ADMIN_EMAIL, env.TEST_ADMIN_PASSWORD);
    if (!c) return;
    await expectTriggerOnlyBlocked(c);
  });
});
