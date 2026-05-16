import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowLeft, MessageCircle, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { ForumPost, getUserForumPosts } from "@/lib/database";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

type SortMode = "new" | "old" | "top";

const replyCount = (post: ForumPost): number =>
  Object.values(post.replies || {}).reduce((sum, r) => sum + 1 + replyCount(r as ForumPost), 0);

const interactions = (post: ForumPost) =>
  (post.likes || 0) + (post.dislikes || 0) + replyCount(post);

const ProfilePosts = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("new");

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    getUserForumPosts(userId)
      .then(setPosts)
      .catch(() => toast.error("Failed to load posts"))
      .finally(() => setIsLoading(false));
  }, [userId]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = posts.filter((p) =>
      !search || p.title?.toLowerCase().includes(q) || p.post?.toLowerCase().includes(q)
    );
    if (sort === "new") list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    else if (sort === "old") list = [...list].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    else if (sort === "top") list = [...list].sort((a, b) => interactions(b) - interactions(a));
    return list;
  }, [posts, search, sort]);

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
                  <MessageCircle className="h-5 w-5 text-primary" />
                  <h1 className="text-xl font-semibold">Posts {!isLoading && <span className="text-sm text-muted-foreground font-normal">({posts.length})</span>}</h1>
                </div>
                <div className="flex items-center gap-2">
                  {(["new", "old", "top"] as SortMode[]).map((s) => (
                    <Button key={s} size="sm" variant={sort === s ? "default" : "outline"} className="capitalize h-7 px-3 text-xs" onClick={() => setSort(s)}>{s}</Button>
                  ))}
                </div>
              </div>
              {posts.length > 8 && (
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search posts…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>{posts.length === 0 ? "No posts yet." : "No results."}</p>
                  {posts.length === 0 && <Link to="/forum"><Button variant="outline" size="sm" className="mt-3">Browse Forum</Button></Link>}
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map((p) => (
                    <div key={p.id} className="border-b border-border pb-3 last:border-0">
                      <Link to={`/post/${p.id}`} className="font-medium hover:underline text-sm">{p.title}</Link>
                      {p.post && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{p.post}</p>}
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>{formatRelativeTime(p.createdAt || 0)}</span>
                        <span>{(p.likes || 0) + (p.dislikes || 0)} reactions · {replyCount(p)} replies</span>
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

export default ProfilePosts;
