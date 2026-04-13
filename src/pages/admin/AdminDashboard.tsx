import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, FileText, BookOpen, Layers, Upload, TrendingUp, UserCheck, UserX, UserMinus } from "lucide-react";

const stats = [
  { label: "Total Students", value: "1,240", icon: Users, change: "+12 this week" },
  { label: "Materials Uploaded", value: "3,542", icon: FileText, change: "+28 this week" },
  { label: "Active Semesters", value: "8", icon: BookOpen, change: "Current" },
  { label: "Departments", value: "5", icon: Layers, change: "Active" },
];

const studentActivity = {
  loggedInToday: [
    { name: "Rahul Kumar", regNo: "2024IT001", lastLogin: "09:15 AM" },
    { name: "Priya Sharma", regNo: "2024IT002", lastLogin: "10:30 AM" },
    { name: "Amit Patel", regNo: "2024IT003", lastLogin: "08:45 AM" },
  ],
  notLoggedInToday: [
    { name: "Sneha Reddy", regNo: "2024IT004", lastLogin: "Apr 11, 2026" },
    { name: "Vikram Singh", regNo: "2024IT005", lastLogin: "Apr 10, 2026" },
  ],
  neverLoggedIn: [
    { name: "Deepak Joshi", regNo: "2024IT010", lastLogin: "Never" },
    { name: "Kavita Nair", regNo: "2024IT011", lastLogin: "Never" },
  ],
};

const recentUploads = [
  { title: "Data Structures - Unit 5", subject: "DS", date: "Apr 12" },
  { title: "DBMS Lab Manual", subject: "DBMS", date: "Apr 11" },
  { title: "OS - Process Scheduling Notes", subject: "OS", date: "Apr 10" },
];

export default function AdminDashboard() {
  return (
    <AppLayout variant="admin" title="Admin Dashboard">
      <div className="space-y-6 animate-fade-in">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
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
          <Button variant="hero" size="sm"><Upload className="h-4 w-4 mr-1" /> Upload Material</Button>
          <Button variant="outline" size="sm"><Users className="h-4 w-4 mr-1" /> Manage Students</Button>
          <Button variant="outline" size="sm"><BookOpen className="h-4 w-4 mr-1" /> Add Semester</Button>
          <Button variant="outline" size="sm"><Layers className="h-4 w-4 mr-1" /> Add Subject</Button>
        </div>

        {/* Student Activity Monitoring */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Logged In Today */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-success" />
                Logged In Today
                <Badge className="bg-success/10 text-success ml-auto">{studentActivity.loggedInToday.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {studentActivity.loggedInToday.map((s) => (
                <div key={s.regNo} className="flex items-center gap-3 p-2 rounded-lg bg-success/5 border border-success/10">
                  <div className="h-2 w-2 rounded-full bg-success" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.regNo} • {s.lastLogin}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Not Logged In Today */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserX className="h-4 w-4 text-destructive" />
                Not Logged In Today
                <Badge className="bg-destructive/10 text-destructive ml-auto">{studentActivity.notLoggedInToday.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {studentActivity.notLoggedInToday.map((s) => (
                <div key={s.regNo} className="flex items-center gap-3 p-2 rounded-lg bg-destructive/5 border border-destructive/10">
                  <div className="h-2 w-2 rounded-full bg-destructive" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.regNo} • Last: {s.lastLogin}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Never Logged In */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <UserMinus className="h-4 w-4 text-muted-foreground" />
                Never Logged In
                <Badge variant="secondary" className="ml-auto">{studentActivity.neverLoggedIn.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {studentActivity.neverLoggedIn.map((s) => (
                <div key={s.regNo} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 border border-border">
                  <div className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.regNo} • {s.lastLogin}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Uploads */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Recent Uploads</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentUploads.map((u, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <FileText className="h-5 w-5 text-accent" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{u.title}</p>
                  <p className="text-xs text-muted-foreground">{u.subject} • {u.date}</p>
                </div>
                <Button variant="ghost" size="sm">Edit</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
