import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Bell, Search, Moon, Sun, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

interface AppLayoutProps {
  children: React.ReactNode;
  variant?: "public" | "admin" | "student";
  title?: string;
}

interface NotificationRow {
  id: string;
  message: string;
  is_read: boolean;
  created_at: string;
  type: string;
}

export function AppLayout({ children, variant = "public", title }: AppLayoutProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle("dark");
  };

  const fetchNotifications = async () => {
    if (!user) return;
    let query = supabase
      .from("notifications")
      .select("id, message, is_read, created_at, type")
      .order("created_at", { ascending: false })
      .limit(15);
    // Admins see all; students see their own
    if (role !== "admin") query = query.eq("user_id", user.id);
    const { data } = await query;
    setNotifications(data ?? []);
  };

  useEffect(() => {
    fetchNotifications();
    if (!user) return;

    // Realtime updates
    const channel = supabase
      .channel("notifications-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => fetchNotifications()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, role]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    if (role !== "admin" || unreadCount === 0) return;
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    fetchNotifications();
  };

  const handleViewAll = () => {
    setOpen(false);
    if (role === "admin") navigate("/admin/logs");
    else navigate("/student/profile");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar variant={variant} />
        <div className="flex-1 flex flex-col">
          <header className="h-14 flex items-center justify-between border-b bg-card px-4 gap-4">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="text-muted-foreground" />
              {title && <h2 className="text-sm font-semibold text-foreground hidden sm:block">{title}</h2>}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search..." className="pl-9 w-56 h-8 text-sm" />
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={toggleDarkMode}>
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 relative text-muted-foreground"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[1rem] px-1 rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="flex items-center justify-between px-3 py-2 border-b">
                    <p className="text-sm font-semibold text-foreground">Notifications</p>
                    {role === "admin" && unreadCount > 0 && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead}>
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Mark all read
                      </Button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-3 py-2.5 border-b last:border-b-0 flex items-start gap-2 ${
                            !n.is_read ? "bg-accent/5" : ""
                          }`}
                        >
                          <div
                            className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
                              n.is_read ? "bg-muted-foreground/30" : "bg-accent"
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-foreground leading-snug">{n.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {(role === "admin" || role === "student") && (
                    <div className="border-t p-2">
                      <Button variant="ghost" size="sm" className="w-full text-xs h-8" onClick={handleViewAll}>
                        View all
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
