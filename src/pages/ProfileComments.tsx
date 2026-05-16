import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowLeft, CornerDownRight, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { ForumPost, getUserForumReplies } from "@/lib/database";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

type SortMode = "new" | "old" | "top";

const ProfileComments = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [replies, setReplies] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("new");

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    getUserForumReplies(userId)
      .then(setReplies)
      .catch(() => toast.error("Failed to load comments"))
      .finally(() => setIsLoading(false));
  }, [userId]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = replies.filter((r) =>
      !search || r.post?.toLowerCase().includes(q) || r.title?.toLowerCase().includes(q)
    );
    if (sort === "new") list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    else if (sort === "old") list = [...list].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    else if (sort === "top") list = [...list].sort((a, b) =>
      ((b.likes || 0) + (b.dislikes || 0)) - ((a.likes || 0) + (a.dislikes || 0))
    );
    return list;
  }, [replies, search, sort]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Button variant="ghost" className="-ml-2 mb-4" onClick={() => navigate(`/user/${userId}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />Back to profile
          </Button>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <CornerDownRight className="h-5 w-5 text-primary" />
                  <h1 className="text-xl font-semibold">Comments {!isLoading && <span className="text-sm text-muted-foreground font-normal">({replies.length})</span>}</h1>
                </div>
                <div className="flex items-center gap-2">
                  {(["new", "old", "top"] as SortMode[]).map((s) => (
                    <Button key={s} size="sm" variant={sort === s ? "default" : "outline"} className="capitalize h-7 px-3 text-xs" onClick={() => setSort(s)}>{s}</Button>
                  ))}
                </div>
              </div>
              {replies.length > 8 && (
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search comments…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <CornerDownRight className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>{replies.length === 0 ? "No comments yet." : "No results."}</p>
                  {replies.length === 0 && <Link to="/forum"><Button variant="outline" size="sm" className="mt-3">Browse Forum</Button></Link>}
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((r) => (
                    <div key={r.id} className="border-b border-border pb-3 last:border-0">
                      <p className="text-xs text-muted-foreground mb-1">on "{r.title}"</p>
                      <p className="text-sm text-foreground">{r.post}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>{formatRelativeTime(r.createdAt || 0)}</span>
                        <span>{(r.likes || 0) + (r.dislikes || 0)} reactions</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProfileComments;
