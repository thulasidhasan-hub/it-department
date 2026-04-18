import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Download, FileText, Bookmark, Eye, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface FileRow {
  id: string;
  title: string;
  file_url: string;
  file_type: string | null;
  file_size: string | null;
  download_count: number;
  subject_id: string;
  semester_id: string;
  created_at: string;
}

interface SubjectRow {
  id: string;
  name: string;
  semester_id: string;
}

interface SemesterRow {
  id: string;
  name: string;
}

export default function StudentMaterials() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [semesters, setSemesters] = useState<SemesterRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const [loadingSemesters, setLoadingSemesters] = useState(true);

  // Fetch semesters
  useEffect(() => {
    supabase.from("semesters").select("id, name").order("name").then(({ data }) => {
      setSemesters(data ?? []);
      setLoadingSemesters(false);
    });
  }, []);

  // Fetch subjects when semester changes
  useEffect(() => {
    if (!selectedSemester) { setSubjects([]); return; }
    supabase.from("subjects").select("id, name, semester_id")
      .eq("semester_id", selectedSemester)
      .order("name")
      .then(({ data }) => setSubjects(data ?? []));
  }, [selectedSemester]);

  // Fetch files
  useEffect(() => {
    let query = supabase.from("files").select("*").order("created_at", { ascending: false });
    if (selectedSemester) query = query.eq("semester_id", selectedSemester);
    if (selectedSubject) query = query.eq("subject_id", selectedSubject);
    query.then(({ data }) => setFiles(data ?? []));
  }, [selectedSemester, selectedSubject]);

  // Fetch bookmarks
  useEffect(() => {
    if (!user) return;
    supabase.from("bookmarks").select("file_id").eq("user_id", user.id)
      .then(({ data }) => {
        setBookmarkedIds(new Set((data ?? []).map(b => b.file_id)));
      });
  }, [user]);

  const toggleBookmark = async (fileId: string) => {
    if (!user) return;
    if (bookmarkedIds.has(fileId)) {
      await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("file_id", fileId);
      setBookmarkedIds(prev => { const n = new Set(prev); n.delete(fileId); return n; });
      toast({ title: "Bookmark removed" });
    } else {
      await supabase.from("bookmarks").insert({ user_id: user.id, file_id: fileId });
      setBookmarkedIds(prev => new Set(prev).add(fileId));
      toast({ title: "Bookmarked!" });
    }
  };

  const resolveSignedUrl = async (file: FileRow): Promise<string | null> => {
    // Support legacy public URLs and new path-only storage refs.
    const path = file.file_url.includes("/materials/")
      ? file.file_url.split("/materials/")[1]
      : file.file_url;
    if (!path) return null;
    const { data, error } = await supabase.storage
      .from("materials")
      .createSignedUrl(path, 60 * 5); // 5 minutes
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  };

  const handleDownload = async (file: FileRow) => {
    if (!user) return;
    await supabase.from("download_logs").insert({ user_id: user.id, file_id: file.id });
    const url = await resolveSignedUrl(file);
    if (!url) {
      toast({ title: "Download failed", description: "Could not access file.", variant: "destructive" });
      return;
    }
    window.open(url, "_blank");
    toast({ title: "Download started", description: file.title });
  };

  const handlePreview = async (file: FileRow) => {
    const url = await resolveSignedUrl(file);
    if (!url) {
      toast({ title: "Preview failed", description: "Could not access file.", variant: "destructive" });
      return;
    }
    setPreviewUrl(url);
    setPreviewTitle(file.title);
  };

  const filteredFiles = files.filter(f =>
    f.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getSubjectName = (subjectId: string) => {
    return subjects.find(s => s.id === subjectId)?.name ?? "";
  };

  return (
    <AppLayout variant="student" title="Study Materials">
      <div className="space-y-6 animate-fade-in">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedSemester} onValueChange={(v) => { setSelectedSemester(v); setSelectedSubject(""); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder={loadingSemesters ? "Loading..." : "All Semesters"} />
            </SelectTrigger>
            <SelectContent>
              {semesters.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {subjects.length > 0 && (
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search materials..." className="pl-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
        </div>

        {/* Subject cards */}
        {subjects.length > 0 && !selectedSubject && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {subjects.map(sub => {
              const count = files.filter(f => f.subject_id === sub.id).length;
              return (
                <Card key={sub.id} className="cursor-pointer hover:shadow-md transition-all hover:ring-2 hover:ring-accent/50" onClick={() => setSelectedSubject(sub.id)}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{sub.name}</p>
                      <p className="text-xs text-muted-foreground">{count} files</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Files list */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              {filteredFiles.length} material{filteredFiles.length !== 1 ? "s" : ""} found
            </h3>
            {selectedSubject && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedSubject("")}>
                <X className="h-3 w-3 mr-1" /> Clear subject
              </Button>
            )}
          </div>

          {filteredFiles.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No materials found. {!selectedSemester && "Select a semester to browse."}</p>
              </CardContent>
            </Card>
          )}

          {filteredFiles.map(file => (
            <Card key={file.id} className="hover:shadow-md transition-all">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                  <FileText className="h-6 w-6 text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{file.title}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-[10px]">{file.file_type ?? "PDF"}</Badge>
                    {file.file_size && <span className="text-xs text-muted-foreground">{file.file_size}</span>}
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Download className="h-3 w-3" /> {file.download_count}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleBookmark(file.id)}>
                    <Bookmark className={`h-4 w-4 ${bookmarkedIds.has(file.id) ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handlePreview(file)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handleDownload(file)}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* PDF Preview Dialog */}
        <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
          <DialogContent className="max-w-4xl h-[80vh]">
            <DialogHeader>
              <DialogTitle className="truncate">{previewTitle}</DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0">
              {previewUrl && (
                <iframe
                  src={previewUrl}
                  className="w-full h-full rounded-lg border"
                  title="PDF Preview"
                />
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
