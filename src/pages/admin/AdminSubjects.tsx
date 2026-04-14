import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Subject { id: string; name: string; semester_id: string; created_at: string }
interface Sem { id: string; name: string }

export default function AdminSubjects() {
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [semesters, setSemesters] = useState<Sem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [semId, setSemId] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    const [s, sem] = await Promise.all([
      supabase.from("subjects").select("*").order("name"),
      supabase.from("semesters").select("id, name").order("name"),
    ]);
    setSubjects(s.data ?? []);
    setSemesters(sem.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSave = async () => {
    if (!name.trim() || !semId) return;
    setSaving(true);
    if (editingId) {
      await supabase.from("subjects").update({ name: name.trim(), semester_id: semId }).eq("id", editingId);
      toast({ title: "Subject updated" });
    } else {
      await supabase.from("subjects").insert({ name: name.trim(), semester_id: semId });
      toast({ title: "Subject added" });
    }
    setSaving(false);
    setDialogOpen(false);
    setEditingId(null);
    setName("");
    setSemId("");
    fetchAll();
  };

  const handleEdit = (s: Subject) => {
    setEditingId(s.id);
    setName(s.name);
    setSemId(s.semester_id);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("subjects").delete().eq("id", id);
    toast({ title: "Subject deleted" });
    fetchAll();
  };

  const getSemName = (id: string) => semesters.find(s => s.id === id)?.name ?? "—";

  return (
    <AppLayout variant="admin" title="Manage Subjects">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Subjects</h1>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setEditingId(null); setName(""); setSemId(""); } }}>
            <DialogTrigger asChild>
              <Button variant="hero" size="sm"><Plus className="h-4 w-4 mr-1" /> Add Subject</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingId ? "Edit" : "Add"} Subject</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Subject Name</Label>
                  <Input placeholder="e.g. Data Structures" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <Select value={semId} onValueChange={setSemId}>
                    <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
                    <SelectContent>
                      {semesters.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-full">
                  {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {editingId ? "Update" : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : subjects.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No subjects yet.</CardContent></Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map(s => (
              <Card key={s.id} className="hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <Badge variant="secondary" className="text-[10px] mt-1">{getSemName(s.semester_id)}</Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(s)}>
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(s.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
