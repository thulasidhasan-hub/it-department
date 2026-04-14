import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Notification {
  id: string;
  message: string;
  type: string;
  is_read: boolean;
  details: any;
  created_at: string;
}

export default function AdminLogs() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
    setNotifications(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    fetchAll();
  };

  const markAllRead = async () => {
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    toast({ title: "All marked as read" });
    fetchAll();
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <AppLayout variant="admin" title="Activity Logs">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">
            Notifications
            {unreadCount > 0 && <Badge className="ml-2 bg-destructive text-destructive-foreground">{unreadCount} new</Badge>}
          </h1>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCircle className="h-4 w-4 mr-1" /> Mark All Read
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : notifications.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No notifications yet.</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => (
              <Card key={n.id} className={`transition-all ${!n.is_read ? "border-accent/30 bg-accent/5" : ""}`}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${n.is_read ? "bg-muted-foreground/30" : "bg-accent"}`} />
                  <Bell className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{n.message}</p>
                    <p className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString("en-IN")}</p>
                  </div>
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
