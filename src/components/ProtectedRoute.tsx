import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { useEffect } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "student";
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  // Discourage indexing & caching of authenticated pages.
  // Real HTTP headers aren't configurable per-route on static hosting,
  // so we inject equivalent <meta> tags while a protected route is mounted.
  useEffect(() => {
    const tags: HTMLMetaElement[] = [];
    const add = (attr: "name" | "httpEquiv", key: string, content: string) => {
      const m = document.createElement("meta");
      if (attr === "name") m.name = key;
      else m.httpEquiv = key;
      m.content = content;
      document.head.appendChild(m);
      tags.push(m);
    };
    add("name", "robots", "noindex, nofollow, noarchive, nosnippet");
    add("name", "googlebot", "noindex, nofollow");
    add("httpEquiv", "Cache-Control", "no-store, no-cache, must-revalidate, private");
    add("httpEquiv", "Pragma", "no-cache");
    add("httpEquiv", "Expires", "0");
    add("httpEquiv", "X-Robots-Tag", "noindex, nofollow, noarchive");
    return () => {
      tags.forEach((t) => t.parentNode?.removeChild(t));
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
