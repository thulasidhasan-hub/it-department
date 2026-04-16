import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Download, FileText, Bookmark, Clock, Eye, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";

const semesters = ["Semester 1", "Semester 2", "Semester 3", "Semester 4", "Semester 5", "Semester 6", "Semester 7", "Semester 8"];

const subjects: Record<string, { name: string; materials: number }[]> = {
  "Semester 3": [
    { name: "Data Structures", materials: 12 },
    { name: "Database Management", materials: 8 },
    { name: "Digital Electronics", materials: 6 },
    { name: "Discrete Mathematics", materials: 10 },
  ],
  "Semester 4": [
    { name: "Operating Systems", materials: 15 },
    { name: "Computer Networks", materials: 9 },
    { name: "Software Engineering", materials: 7 },
    { name: "Theory of Computation", materials: 5 },
  ],
};

const materials = [
  { id: 1, title: "Data Structures - Complete Notes", type: "PDF", size: "2.4 MB", downloads: 342, bookmarked: true },
  { id: 2, title: "Sorting Algorithms Explained", type: "PDF", size: "1.1 MB", downloads: 215, bookmarked: false },
  { id: 3, title: "Trees & Graphs - Lecture Slides", type: "PPT", size: "5.6 MB", downloads: 189, bookmarked: true },
  { id: 4, title: "Lab Manual - Linked Lists", type: "PDF", size: "800 KB", downloads: 156, bookmarked: false },
];

const recentlyViewed = [
  { title: "DBMS Normalization Notes", time: "2 hours ago" },
  { title: "OS Process Scheduling", time: "Yesterday" },
  { title: "CN - TCP/IP Model", time: "2 days ago" },
];

export default function StudentDashboard() {
  const { profile } = useAuth();
  const [selectedSemester, setSelectedSemester] = useState("Semester 3");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set([1, 3]));

  const currentSubjects = subjects[selectedSemester] || [];

  const toggleBookmark = (id: number) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredMaterials = materials.filter((m) =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout variant="student" title="Student Dashboard">
      <div className="space-y-6 animate-fade-in">
        {/* Welcome */}
        <div className="gradient-hero rounded-2xl p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-primary-foreground">Welcome back, {profile?.name?.split(" ")[0] ?? "Student"}! 👋</h2>
          <p className="text-primary-foreground/70 text-sm mt-1">Continue where you left off or explore new materials.</p>
        </div>

        {/* Semester & Subject Selection */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedSemester} onValueChange={(v) => { setSelectedSemester(v); setSelectedSubject(null); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Select Semester" />
            </SelectTrigger>
            <SelectContent>
              {semesters.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search materials..." className="pl-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Subjects */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Subjects</h3>
            {currentSubjects.map((sub) => (
              <Card
                key={sub.name}
                className={`cursor-pointer transition-all hover:shadow-md ${selectedSubject === sub.name ? "ring-2 ring-accent" : ""}`}
                onClick={() => setSelectedSubject(sub.name)}
              >
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-accent" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{sub.name}</p>
                    <p className="text-xs text-muted-foreground">{sub.materials} materials</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Materials */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">
              {selectedSubject ? `${selectedSubject} Materials` : "All Materials"}
            </h3>
            {filteredMaterials.map((m) => (
              <Card key={m.id} className="hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
                    <FileText className="h-6 w-6 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <Badge variant="secondary" className="text-[10px]">{m.type}</Badge>
                      <span className="text-xs text-muted-foreground">{m.size}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Download className="h-3 w-3" /> {m.downloads}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleBookmark(m.id)}>
                      <Bookmark className={`h-4 w-4 ${bookmarks.has(m.id) ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Recently Viewed */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" /> Recently Viewed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-3 gap-3">
              {recentlyViewed.map((r, i) => (
                <div key={i} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                  <p className="text-sm font-medium text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{r.time}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
