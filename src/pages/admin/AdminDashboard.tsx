import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, FileText, BookOpen, Layers, Upload, TrendingUp, UserCheck, UserX, UserMinus, Bell, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

interface ProfileRow {
  name: string;
  register_number: string | null;
  last_login: string | null;
  user_id: string;
}

interface NotificationRow {
  id: string;
  message: string;
  type: string;
  is_read: boolean;
  details: any;
  created_at: string;
}

const CHART_COLORS = ["hsl(var(--accent))", "hsl(var(--primary))", "hsl(var(--destructive))", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899", "#06b6d4"];

export default function AdminDashboard() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [stats, setStats] = useState({ students: 0, files: 0, semesters: 0, departments: 0 });
  const [downloadsBySubject, setDownloadsBySubject] = useState<{ name: string; downloads: number }[]>([]);
  const [loginTrend, setLoginTrend] = useState<{ date: string; logins: number }[]>([]);
  const [materialsBySemester, setMaterialsBySemester] = useState<{ name: string; count: number }[]>([]);

  useEffect(() => {
    // Fetch student profiles
    supabase.from("profiles").select("name, register_number, last_login, user_id").then(({ data }) => {
      setProfiles(data ?? []);
      setStats(prev => ({ ...prev, students: (data ?? []).length }));

      // Build login trend from last_login dates (last 7 days)
      const days: Record<string, number> = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split("T")[0];
        days[key] = 0;
      }
      (data ?? []).forEach(p => {
        if (p.last_login) {
          const key = p.last_login.split("T")[0];
          if (days[key] !== undefined) days[key]++;
        }
      });
      setLoginTrend(Object.entries(days).map(([date, logins]) => ({
        date: new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        logins,
      })));
    });

    // Fetch notifications
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setNotifications(data ?? []));

    // Fetch counts
    supabase.from("files").select("id", { count: "exact", head: true }).then(({ count }) =>
      setStats(prev => ({ ...prev, files: count ?? 0 })));
    supabase.from("semesters").select("id", { count: "exact", head: true }).then(({ count }) =>
      setStats(prev => ({ ...prev, semesters: count ?? 0 })));
    supabase.from("departments").select("id", { count: "exact", head: true }).then(({ count }) =>
      setStats(prev => ({ ...prev, departments: count ?? 0 })));

    // Downloads by subject (top files)
    supabase.from("files").select("title, download_count").order("download_count", { ascending: false }).limit(6)
      .then(({ data }) => {
        setDownloadsBySubject((data ?? []).map(f => ({
          name: f.title.length > 20 ? f.title.substring(0, 20) + "…" : f.title,
          downloads: f.download_count,
        })));
      });

    // Materials by semester
    supabase.from("files").select("semester_id").then(async ({ data: filesData }) => {
      const { data: sems } = await supabase.from("semesters").select("id, name");
      if (!filesData || !sems) return;
      const counts: Record<string, number> = {};
      filesData.forEach(f => { counts[f.semester_id] = (counts[f.semester_id] || 0) + 1; });
      setMaterialsBySemester(sems.map(s => ({ name: s.name.replace("Semester ", "Sem "), count: counts[s.id] || 0 })).filter(s => s.count > 0));
    });
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const loggedInToday = profiles.filter(p => p.last_login && p.last_login.startsWith(today));
  const notLoggedInToday = profiles.filter(p => p.last_login && !p.last_login.startsWith(today));
  const neverLoggedIn = profiles.filter(p => !p.last_login);

  const formatTime = (iso: string | null) => {
    if (!iso) return "Never";
    const d = new Date(iso);
    return d.toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });
  };

  const statCards = [
    { label: "Total Students", value: stats.students.toString(), icon: Users, change: "Registered" },
    { label: "Materials Uploaded", value: stats.files.toString(), icon: FileText, change: "Files" },
    { label: "Active Semesters", value: stats.semesters.toString(), icon: BookOpen, change: "Current" },
    { label: "Departments", value: stats.departments.toString(), icon: Layers, change: "Active" },
  ];

  return (
    <AppLayout variant="admin" title="Admin Dashboard">
      <div className="space-y-6 animate-fade-in">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold text-foreground">{s.value}</p>
                    <p className="text-xs text-accent flex items-center gap-1 mt-1">
                      <TrendingUp className="h-3 w-3" /> {s.change}
                    </p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <s.icon className="h-5 w-5 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Button variant="hero" size="sm" asChild><Link to="/admin/files"><Upload className="h-4 w-4 mr-1" /> Upload Material</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/admin/students"><Users className="h-4 w-4 mr-1" /> Manage Students</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/admin/semesters"><BookOpen className="h-4 w-4 mr-1" /> Add Semester</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/admin/subjects"><FileText className="h-4 w-4 mr-1" /> Add Subject</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/admin/departments"><Layers className="h-4 w-4 mr-1" /> Departments</Link></Button>
        </div>

        {/* Charts Section */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Download Statistics */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-accent" /> Top Downloaded Materials
              </CardTitle>
            </CardHeader>
            <CardContent>
              {downloadsBySubject.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">No download data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={downloadsBySubject} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="downloads" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Materials by Semester Pie */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" /> Materials by Semester
              </CardTitle>
            </CardHeader>
            <CardContent>
              {materialsBySemester.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">No materials yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={materialsBySemester} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, count }) => `${name}: ${count}`} labelLine={false}>
                      {materialsBySemester.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Login Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" /> Login Trend (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={loginTrend} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="logins" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Student Activity Monitoring */}
        <div className="grid lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-success" />
                Logged In Today
                <Badge className="bg-success/10 text-success ml-auto">{loggedInToday.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-auto">
              {loggedInToday.length === 0 && <p className="text-xs text-muted-foreground">No logins today yet</p>}
              {loggedInToday.map((s) => (
                <div key={s.user_id} className="flex items-center gap-3 p-2 rounded-lg bg-success/5 border border-success/10">
                  <div className="h-2 w-2 rounded-full bg-success" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.register_number} • {formatTime(s.last_login)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserX className="h-4 w-4 text-destructive" />
                Not Logged In Today
                <Badge className="bg-destructive/10 text-destructive ml-auto">{notLoggedInToday.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-auto">
              {notLoggedInToday.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
              {notLoggedInToday.map((s) => (
                <div key={s.user_id} className="flex items-center gap-3 p-2 rounded-lg bg-destructive/5 border border-destructive/10">
                  <div className="h-2 w-2 rounded-full bg-destructive" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.register_number} • Last: {formatTime(s.last_login)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserMinus className="h-4 w-4 text-muted-foreground" />
                Never Logged In
                <Badge variant="secondary" className="ml-auto">{neverLoggedIn.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-auto">
              {neverLoggedIn.length === 0 && <p className="text-xs text-muted-foreground">All students have logged in</p>}
              {neverLoggedIn.map((s) => (
                <div key={s.user_id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 border border-border">
                  <div className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.register_number} • Never</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Login Notifications */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Bell className="h-4 w-4 text-accent" /> Recent Login Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-60 overflow-auto">
            {notifications.length === 0 && <p className="text-xs text-muted-foreground">No notifications yet</p>}
            {notifications.map((n) => (
              <div key={n.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className={`h-2 w-2 rounded-full ${n.is_read ? "bg-muted-foreground/30" : "bg-accent"}`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{n.message}</p>
                  <p className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString("en-IN")}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
