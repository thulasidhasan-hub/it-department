import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Upload, FileText, Trash2, Loader2, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface FileRow { id: string; title: string; file_url: string; file_type: string | null; file_size: string | null; download_count: number; subject_id: string; semester_id: string; created_at: string }
interface Sem { id: string; name: string }
interface Sub { id: string; name: string; semester_id: string }

export default function AdminFiles() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [files, setFiles] = useState<FileRow[]>([]);
  const [semesters, setSemesters] = useState<Sem[]>([]);
  const [subjects, setSubjects] = useState<Sub[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [semId, setSemId] = useState("");
  const [subId, setSubId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchAll = async () => {
    const [f, sem, sub] = await Promise.all([
      supabase.from("files").select("*").order("created_at", { ascending: false }),
      supabase.from("semesters").select("id, name, department_id").order("name"),
      supabase.from("subjects").select("id, name, semester_id").order("name"),
    ]);
    setFiles(f.data ?? []);
    setSemesters(sem.data ?? []);
    setSubjects(sub.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const filteredSubjects = semId ? subjects.filter(s => s.semester_id === semId) : subjects;

  const handleUpload = async () => {
    if (!title.trim() || !semId || !subId || !file || !user) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "pdf";
      const path = `${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("materials").upload(path, file);
      if (uploadError) throw uploadError;

      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

      // Store the storage object path (not a public URL). Bucket is private — we generate
      // short-lived signed URLs at download/preview time.
      const { data: inserted, error: insertError } = await supabase.from("files").insert({
        title: title.trim(),
        file_url: path,
        file_type: ext.toUpperCase(),
        file_size: sizeStr,
        semester_id: semId,
        subject_id: subId,
        uploaded_by: user.id,
      }).select("id").single();
      if (insertError) throw insertError;

      // Notify only students enrolled in this semester's department
      try {
        const subjectName = getSubName(subId);
        const semesterName = getSemName(semId);
        const notifMessage = `New material uploaded: "${title.trim()}" (${subjectName} • ${semesterName})`;

        const sem = semesters.find((s) => s.id === semId) as any;
        const departmentId: string | undefined = sem?.department_id;
        let departmentName: string | null = null;
        if (departmentId) {
          const { data: dept } = await supabase
            .from("departments")
            .select("name")
            .eq("id", departmentId)
            .maybeSingle();
          departmentName = dept?.name ?? null;
        }

        const { data: studentRoles } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "student");
        const studentIds = (studentRoles ?? []).map((r) => r.user_id);

        let targetIds: string[] = studentIds;
        if (departmentName && studentIds.length > 0) {
          const { data: matchingProfiles } = await supabase
            .from("profiles")
            .select("user_id")
            .in("user_id", studentIds)
            .eq("department", departmentName);
          const matched = (matchingProfiles ?? []).map((p) => p.user_id);
          // Fall back to all students if no profile has the department set yet
          targetIds = matched.length > 0 ? matched : studentIds;
        }

        if (targetIds.length > 0) {
          const rows = targetIds.map((uid) => ({
            user_id: uid,
            type: "upload",
            message: notifMessage,
            details: { file_id: inserted?.id, subject_id: subId, semester_id: semId },
          }));
          await supabase.from("notifications").insert(rows);
        }
      } catch (notifyErr) {
        console.error("Failed to notify students:", notifyErr);
      }

      toast({ title: "✅ Uploaded successfully", description: `"${title.trim()}" is now available to students.` });
      setDialogOpen(false);
      setTitle("");
      setSemId("");
      setSubId("");
      setFile(null);
      fetchAll();
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    }
    setUploading(false);
  };

  const handleDelete = async (f: FileRow) => {
    if (!confirm(`Delete "${f.title}"? This cannot be undone.`)) return;
    // Support both legacy (full public URL) and new (path-only) storage references.
    const storagePath = f.file_url.includes("/materials/")
      ? f.file_url.split("/materials/")[1]
      : f.file_url;
    if (storagePath) {
      await supabase.storage.from("materials").remove([storagePath]);
    }
    const { error } = await supabase.from("files").delete().eq("id", f.id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "File deleted" });
    fetchAll();
  };

  const getSemName = (id: string) => semesters.find(s => s.id === id)?.name ?? "—";
  const getSubName = (id: string) => subjects.find(s => s.id === id)?.name ?? "—";

  return (
    <AppLayout variant="admin" title="Upload Materials">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Study Materials</h1>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setTitle(""); setSemId(""); setSubId(""); setFile(null); } }}>
            <DialogTrigger asChild>
              <Button variant="hero" size="sm"><Upload className="h-4 w-4 mr-1" /> Upload Material</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Upload Study Material</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input placeholder="e.g. Data Structures - Unit 1 Notes" value={title} onChange={e => setTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <Select value={semId} onValueChange={(v) => { setSemId(v); setSubId(""); }}>
                    <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
                    <SelectContent>
                      {semesters.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select value={subId} onValueChange={setSubId}>
                    <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {filteredSubjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>File (PDF, PPT, DOC)</Label>
                  <Input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx" onChange={e => setFile(e.target.files?.[0] ?? null)} />
                </div>
                <Button onClick={handleUpload} disabled={uploading || !file || !title || !semId || !subId} className="w-full">
                  {uploading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Upload
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : files.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No materials uploaded yet.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {files.map(f => (
              <Card key={f.id} className="hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <FileText className="h-6 w-6 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{f.title}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[10px]">{f.file_type ?? "PDF"}</Badge>
                      <Badge variant="outline" className="text-[10px]">{getSemName(f.semester_id)}</Badge>
                      <Badge variant="outline" className="text-[10px]">{getSubName(f.subject_id)}</Badge>
                      {f.file_size && <span className="text-xs text-muted-foreground">{f.file_size}</span>}
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Download className="h-3 w-3" /> {f.download_count}
                      </span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(f)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
