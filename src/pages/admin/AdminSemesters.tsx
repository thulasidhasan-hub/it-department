import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BookOpen, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Sem { id: string; name: string; department_id: string | null; created_at: string }
interface Dept { id: string; name: string }

export default function AdminSemesters() {
  const { toast } = useToast();
  const [semesters, setSemesters] = useState<Sem[]>([]);
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [deptId, setDeptId] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    const [s, d] = await Promise.all([
      supabase.from("semesters").select("*").order("name"),
      supabase.from("departments").select("id, name").order("name"),
    ]);
    setSemesters(s.data ?? []);
    setDepartments(d.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const payload = { name: name.trim(), department_id: deptId || null };
    if (editingId) {
      await supabase.from("semesters").update(payload).eq("id", editingId);
      toast({ title: "Semester updated" });
    } else {
      await supabase.from("semesters").insert(payload);
      toast({ title: "Semester added" });
    }
    setSaving(false);
    setDialogOpen(false);
    setEditingId(null);
    setName("");
    setDeptId("");
    fetchAll();
  };

  const handleEdit = (s: Sem) => {
    setEditingId(s.id);
    setName(s.name);
    setDeptId(s.department_id ?? "");
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("semesters").delete().eq("id", id);
    toast({ title: "Semester deleted" });
    fetchAll();
  };

  const getDeptName = (id: string | null) => departments.find(d => d.id === id)?.name ?? "—";

  return (
    <AppLayout variant="admin" title="Manage Semesters">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Semesters</h1>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setEditingId(null); setName(""); setDeptId(""); } }}>
            <DialogTrigger asChild>
              <Button variant="hero" size="sm"><Plus className="h-4 w-4 mr-1" /> Add Semester</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingId ? "Edit" : "Add"} Semester</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Semester Name</Label>
                  <Input placeholder="e.g. Semester 1" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select value={deptId} onValueChange={setDeptId}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>
                      {departments.map(d => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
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
        ) : semesters.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">No semesters yet.</CardContent></Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {semesters.map(s => (
              <Card key={s.id} className="hover:shadow-md transition-all">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{getDeptName(s.department_id)}</p>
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
