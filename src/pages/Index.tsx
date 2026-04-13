import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Download, Users, FileText, ArrowRight, Megaphone, Clock } from "lucide-react";
import { Link } from "react-router-dom";

const announcements = [
  { id: 1, title: "Mid-Semester Exams Schedule Released", date: "Apr 10, 2026", urgent: true },
  { id: 2, title: "New Study Materials for Data Structures", date: "Apr 8, 2026", urgent: false },
  { id: 3, title: "Workshop on Machine Learning - Register Now", date: "Apr 5, 2026", urgent: false },
  { id: 4, title: "Project Submission Deadline Extended", date: "Apr 3, 2026", urgent: true },
];

const latestMaterials = [
  { id: 1, title: "Operating Systems - Unit 3 Notes", subject: "OS", semester: "Sem 4" },
  { id: 2, title: "Database Management Systems Lab Manual", subject: "DBMS", semester: "Sem 3" },
  { id: 3, title: "Computer Networks - PPT Slides", subject: "CN", semester: "Sem 5" },
];

const stats = [
  { label: "Total Students", value: "1,240", icon: Users, color: "text-accent" },
  { label: "Study Materials", value: "3,500+", icon: FileText, color: "text-info" },
  { label: "Downloads Today", value: "892", icon: Download, color: "text-success" },
  { label: "Active Courses", value: "48", icon: BookOpen, color: "text-warning" },
];

export default function Index() {
  return (
    <AppLayout variant="public" title="Home">
      <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
        {/* Hero Section */}
        <section className="gradient-hero rounded-2xl p-8 md:p-12 text-center space-y-4">
          <h1 className="text-2xl md:text-4xl lg:text-5xl font-extrabold text-primary-foreground leading-tight">
            DEPARTMENT OF<br />INFORMATION TECHNOLOGY
          </h1>
          <p className="text-primary-foreground/70 text-sm md:text-base max-w-2xl mx-auto">
            Smart Student Resource & Activity Management System — Access study materials, track progress, and stay connected.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
            <Button variant="hero" size="lg" asChild>
              <Link to="/student-login">Student Portal <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button variant="hero-outline" size="lg" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" asChild>
              <Link to="/admin-login">Admin Login</Link>
            </Button>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="animate-slide-up">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-lg bg-muted flex items-center justify-center ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Announcements */}
          <Card className="animate-slide-up">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-accent" /> Announcements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{a.title}</p>
                      {a.urgent && <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Urgent</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Clock className="h-3 w-3" /> {a.date}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Latest Materials */}
          <Card className="animate-slide-up">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-accent" /> Latest Materials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {latestMaterials.map((m) => (
                <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-accent" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{m.title}</p>
                    <p className="text-xs text-muted-foreground">{m.subject} • {m.semester}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* About */}
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle className="text-lg">About the Department</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The Department of Information Technology is committed to providing quality education and resources to students.
              Our Smart Resource Management System enables seamless access to study materials, organized by semester and subject,
              with real-time activity tracking and smart notifications. We aim to create a digitally empowered learning environment
              that bridges the gap between students and academic resources.
            </p>
          </CardContent>
        </Card>

        {/* Quick Access */}
        <section className="grid sm:grid-cols-3 gap-4">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group animate-slide-up">
            <CardContent className="p-6 text-center space-y-2">
              <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <BookOpen className="h-6 w-6 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground">Browse Materials</h3>
              <p className="text-xs text-muted-foreground">Access study resources by semester</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group animate-slide-up">
            <CardContent className="p-6 text-center space-y-2">
              <div className="h-12 w-12 rounded-xl bg-info/10 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <Users className="h-6 w-6 text-info" />
              </div>
              <h3 className="font-semibold text-foreground">Student Portal</h3>
              <p className="text-xs text-muted-foreground">Login to access your dashboard</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group animate-slide-up">
            <CardContent className="p-6 text-center space-y-2">
              <div className="h-12 w-12 rounded-xl bg-warning/10 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <Download className="h-6 w-6 text-warning" />
              </div>
              <h3 className="font-semibold text-foreground">Download Center</h3>
              <p className="text-xs text-muted-foreground">Quick access to recent uploads</p>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
