import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContext {
  user: User | null;
  session: Session | null;
  role: "admin" | "student" | null;
  profile: { name: string; register_number: string | null; department: string | null; email: string; last_login: string | null } | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, meta: { name: string; register_number?: string; role?: string }) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthContext | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<"admin" | "student" | null>(null);
  const [profile, setProfile] = useState<AuthContext["profile"]>(null);
  const [loading, setLoading] = useState(true);

  const fetchRole = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    return data?.role ?? null;
  };

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("name, register_number, department, email, last_login")
      .eq("user_id", userId)
      .maybeSingle();
    return data ?? null;
  };

  const notifyAdminOfLogin = async (userId: string, userName: string, regNo: string | null) => {
    try {
      const now = new Date();
      const todayStr = now.toISOString().split("T")[0];
      const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

      await supabase.from("notifications").insert({
        user_id: userId,
        message: `${userName} (${regNo ?? "N/A"}) logged in at ${timeStr}`,
        type: "login",
        details: { student_name: userName, register_number: regNo, login_date: todayStr, login_time: timeStr },
      });

      // Log activity
      await supabase.from("activity_logs").insert({
        user_id: userId,
        action: "login",
        details: { date: todayStr, time: timeStr },
      });

      // Trigger edge function for email alert
      supabase.functions.invoke("notify-admin-login", {
        body: { student_name: userName, register_number: regNo, login_time: timeStr },
      }).catch(console.error);
    } catch (e) {
      console.error("Notification error:", e);
    }
  };

  useEffect(() => {
    // IMPORTANT: onAuthStateChange must not block with awaits - use .then() pattern
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, sess) => {
        setSession(sess);
        setUser(sess?.user ?? null);
        if (!sess?.user) {
          setRole(null);
          setProfile(null);
          setLoading(false);
          return;
        }
        // Use setTimeout to avoid blocking the auth callback
        setTimeout(() => {
          Promise.all([fetchRole(sess.user.id), fetchProfile(sess.user.id)])
            .then(([userRole, userProfile]) => {
              setRole(userRole);
              setProfile(userProfile);
              setLoading(false);

              supabase.from("profiles").update({ last_login: new Date().toISOString() }).eq("user_id", sess.user.id).then(() => {});

              if (event === "SIGNED_IN" && userRole === "student" && userProfile) {
                notifyAdminOfLogin(sess.user.id, userProfile.name, userProfile.register_number).catch(console.error);
              }
            })
            .catch(() => setLoading(false));
        }, 0);
      }
    );

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      if (!sess?.user) {
        setSession(null);
        setUser(null);
        setLoading(false);
        return;
      }
      setSession(sess);
      setUser(sess.user);
      Promise.all([fetchRole(sess.user.id), fetchProfile(sess.user.id)])
        .then(([r, p]) => {
          setRole(r);
          setProfile(p);
          setLoading(false);
        });
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) {
      const [userRole, userProfile] = await Promise.all([
        fetchRole(data.user.id),
        fetchProfile(data.user.id),
      ]);
      setUser(data.user);
      setSession(data.session);
      setRole(userRole);
      setProfile(userProfile);
      setLoading(false);

      // Fire-and-forget notifications
      supabase.from("profiles").update({ last_login: new Date().toISOString() }).eq("user_id", data.user.id).then(() => {});
      if (userRole === "student" && userProfile) {
        notifyAdminOfLogin(data.user.id, userProfile.name, userProfile.register_number).catch(console.error);
      }
    }
    return { error: error?.message ?? null };
  };

  const signUp = async (email: string, password: string, meta: { name: string; register_number?: string; role?: string }) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: meta, emailRedirectTo: window.location.origin },
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthCtx.Provider value={{ user, session, role, profile, loading, signIn, signUp, signOut }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
