import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Mail, Hash, Building2, Clock, Download, Bookmark, FileText, Loader2, Eye, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface DownloadItem {
  id: string;
  created_at: string;
  file: { id: string; title: string; file_type: string | null; file_url: string } | null;
}

interface BookmarkItem {
  id: string;
  created_at: string;
  file_id: string;
  file: { id: string; title: string; file_type: string | null; file_url: string } | null;
}

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"info" | "downloads" | "bookmarks">("info");

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [dlRes, bmRes] = await Promise.all([
        supabase
          .from("download_logs")
          .select("id, created_at, file:files(id, title, file_type, file_url)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("bookmarks")
          .select("id, created_at, file_id, file:files(id, title, file_type, file_url)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      setDownloads((dlRes.data as any) ?? []);
      setBookmarks((bmRes.data as any) ?? []);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const removeBookmark = async (bookmarkId: string) => {
    await supabase.from("bookmarks").delete().eq("id", bookmarkId);
    setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
    toast({ title: "Bookmark removed" });
  };

  const tabs = [
    { key: "info" as const, label: "Profile", icon: User },
    { key: "downloads" as const, label: "Downloads", icon: Download },
    { key: "bookmarks" as const, label: "Bookmarks", icon: Bookmark },
  ];

  return (
    <AppLayout variant="student" title="My Profile">
      <div className="space-y-6 animate-fade-in">
        {/* Profile Header */}
        <div className="gradient-hero rounded-2xl p-6 md:p-8 flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary-foreground/20 flex items-center justify-center shrink-0">
            <User className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-primary-foreground">
              {profile?.name ?? "Student"}
            </h2>
            <p className="text-primary-foreground/70 text-sm mt-1">
              {profile?.register_number ?? profile?.email}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border pb-0">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === tab.key
                  ? "border-accent text-accent"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.key === "downloads" && <Badge variant="secondary" className="text-[10px] ml-1">{downloads.length}</Badge>}
              {tab.key === "bookmarks" && <Badge variant="secondary" className="text-[10px] ml-1">{bookmarks.length}</Badge>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Profile Info Tab */}
            {activeTab === "info" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <User className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Full Name</p>
                      <p className="text-sm font-medium text-foreground">{profile?.name}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Mail className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm font-medium text-foreground truncate">{profile?.email}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Hash className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Register Number</p>
                      <p className="text-sm font-medium text-foreground">{profile?.register_number ?? "N/A"}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p className="text-sm font-medium text-foreground">{profile?.department ?? "Information Technology"}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Clock className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Last Login</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile?.last_login ? new Date(profile.last_login).toLocaleString("en-IN") : "Now"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Download className="h-5 w-5 text-accent shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Total Downloads</p>
                      <p className="text-sm font-medium text-foreground">{downloads.length}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Downloads Tab */}
            {activeTab === "downloads" && (
              <div className="space-y-3">
                {downloads.length === 0 ? (
                  <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No downloads yet. Browse materials to get started!</CardContent></Card>
                ) : (
                  downloads.map((dl) => (
                    <Card key={dl.id} className="hover:shadow-md transition-all">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5 text-accent" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {dl.file?.title ?? "Unknown File"}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-[10px]">{dl.file?.file_type ?? "PDF"}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(dl.created_at).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                        {dl.file?.file_url && (
                          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                            <a href={dl.file.file_url} target="_blank" rel="noopener noreferrer">
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </a>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}

            {/* Bookmarks Tab */}
            {activeTab === "bookmarks" && (
              <div className="space-y-3">
                {bookmarks.length === 0 ? (
                  <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No bookmarks yet. Bookmark materials for quick access!</CardContent></Card>
                ) : (
                  bookmarks.map((bm) => (
                    <Card key={bm.id} className="hover:shadow-md transition-all">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                          <Bookmark className="h-5 w-5 text-accent fill-accent" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {bm.file?.title ?? "Unknown File"}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-[10px]">{bm.file?.file_type ?? "PDF"}</Badge>
                            <span className="text-xs text-muted-foreground">
                              Saved {new Date(bm.created_at).toLocaleDateString("en-IN")}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {bm.file?.file_url && (
                            <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                              <a href={bm.file.file_url} target="_blank" rel="noopener noreferrer">
                                <Eye className="h-4 w-4 text-muted-foreground" />
                              </a>
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeBookmark(bm.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
