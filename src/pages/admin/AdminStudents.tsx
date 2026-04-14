import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Profile {
  name: string;
  register_number: string | null;
  email: string;
  department: string | null;
  last_login: string | null;
  user_id: string;
}

export default function AdminStudents() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("profiles").select("name, register_number, email, department, last_login, user_id")
      .order("name")
      .then(({ data }) => { setProfiles(data ?? []); setLoading(false); });
  }, []);

  const today = new Date().toISOString().split("T")[0];

  return (
    <AppLayout variant="admin" title="Manage Students">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Students ({profiles.length})</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-3">
            {profiles.map(p => {
              const isOnline = p.last_login?.startsWith(today);
              return (
                <Card key={p.user_id} className="hover:shadow-md transition-all">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                      <Users className="h-5 w-5 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{p.register_number ?? p.email}</span>
                        {p.department && <Badge variant="outline" className="text-[10px]">{p.department}</Badge>}
                      </div>
                    </div>
                    <Badge variant={isOnline ? "default" : "secondary"} className="text-[10px]">
                      {isOnline ? "Online Today" : p.last_login ? `Last: ${new Date(p.last_login).toLocaleDateString("en-IN")}` : "Never"}
                    </Badge>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
