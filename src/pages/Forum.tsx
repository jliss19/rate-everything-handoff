import SEOHead from "@/components/SEOHead";
import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getTopLevelForumPosts,
  createOrUpdateForumPost,
  ForumPost,
} from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { MessageCircle, ThumbsUp, Clock, Plus, Search, TrendingUp, Flame, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

type SortMode = "latest" | "top" | "hot";

const Forum = () => {
  const [searchParams] = useSearchParams();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>((searchParams.get("sort") as SortMode) ?? "latest");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  const load = async () => {
    setIsLoading(true);
    try {
      const data = await getTopLevelForumPosts();
      setPosts(data);
    } catch {
      toast.error("Failed to load posts");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      toast.error("Please fill in both the title and content");
      return;
    }
    if (!currentUser) { toast.error("Sign in to post"); return; }
    setSubmitting(true);
    try {
      const name = currentUser.isAnonymous ? "Anonymous" : currentUser.name;
      const id = await createOrUpdateForumPost(
        { title: newTitle.trim(), post: newContent.trim(), category: newCategory || undefined },
        { name, id: currentUser.id }
      );
      const newPost: ForumPost = {
        id,
        title: newTitle.trim(),
        post: newContent.trim(),
        category: newCategory || undefined,
        userName: name,
        userid: currentUser.id,
        createdAt: Date.now(),
        updatedAt: new Date().toLocaleString(),
        likes: 0,
        parentid: "N/A",
        isReply: false,
        itemid: "N/A",
        replies: {},
      };
      setPosts((prev) => [newPost, ...prev]);
      setNewTitle("");
      setNewContent("");
      setNewCategory("");
      setCreateOpen(false);
      toast.success("Post created!");
    } catch {
      toast.error("Failed to create post");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    let result = posts;
    if (filterCategory) {
      result = result.filter((p) => p.category === filterCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.post?.toLowerCase().includes(q) ||
          p.userName?.toLowerCase().includes(q)
      );
    }
    if (sort === "latest") return [...result].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (sort === "top") return [...result].sort((a, b) => (b.likes || 0) - (a.likes || 0));
    if (sort === "hot") return [...result].sort((a, b) => replyCount(b) - replyCount(a));
    return result;
  }, [posts, search, sort, filterCategory]);

  // Derive categories that actually have posts
  const usedCategories = useMemo(() => {
    const names = new Set(posts.map((p) => p.category).filter(Boolean) as string[]);
    return CATEGORIES.filter((c) => names.has(c.name));
  }, [posts]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Community Forum"
        description="Discuss and debate anything in the RateEverything community forum. Share opinions on movies, music, games, books, and more."
        url="/forum"
      />
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">

          {/* Header row */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Community Forum</h1>
              <p className="text-muted-foreground mt-1">Share opinions and start discussions</p>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Post
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a new post</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-2">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Title</label>
                    <Input
                      placeholder="What's this about?"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Content</label>
                    <Textarea
                      placeholder="Share your thoughts..."
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      rows={6}
                      maxLength={2000}
                    />
                    <p className="text-xs text-muted-foreground mt-1 text-right">{newContent.length}/2000</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Category (optional)</label>
                    <Select value={newCategory || "none"} onValueChange={(v) => setNewCategory(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No category</SelectItem>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreate} disabled={submitting} className="w-full">
                    {submitting ? "Posting..." : "Post"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Category filter chips */}
          {usedCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {usedCategories.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setFilterCategory(filterCategory === c.name ? null : c.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    filterCategory === c.name
                      ? `${c.bg} ${c.color} border-current`
                      : "border-border text-muted-foreground hover:border-primary"
                  }`}
                >
                  {c.name}
                  {filterCategory === c.name && <X className="h-3 w-3" />}
                </button>
              ))}
            </div>
          )}

          {/* Search + sort row */}
          <div className="flex gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search posts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-card border-border"
              />
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as SortMode)}>
              <SelectTrigger className="w-36 bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="latest">
                  <span className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />Latest</span>
                </SelectItem>
                <SelectItem value="top">
                  <span className="flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5" />Top</span>
                </SelectItem>
                <SelectItem value="hot">
                  <span className="flex items-center gap-2"><Flame className="h-3.5 w-3.5" />Most Replies</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Post list */}
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                {search || filterCategory ? (
                  <p>No posts match your filters</p>
                ) : (
                  <>
                    <p className="font-medium mb-1">No posts yet</p>
                    <p className="text-sm">Be the first to start a discussion.</p>
                  </>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filtered.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

const replyCount = (post: ForumPost) => Object.keys(post.replies || {}).length;

const PostCard = ({ post }: { post: ForumPost }) => {
  const navigate = useNavigate();
  const catColor = CATEGORIES.find((c) => c.name === post.category)?.color;
  return (
    <Card
      className="bg-card border-border hover:border-primary transition-colors cursor-pointer"
      onClick={() => navigate(`/post/${post.id}`, { state: { post } })}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1">
                {post.title}
              </h3>
              {post.category && (
                <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>
                  {post.category}
                </Badge>
              )}
            </div>
            {post.post && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{post.post}</p>
            )}
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <Link
                to={`/user/${post.userid}`}
                className="font-medium text-foreground hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {post.userName}
              </Link>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(post.createdAt)}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <MessageCircle className="h-4 w-4" />
              {replyCount(post)}
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUp className="h-4 w-4" />
              {post.likes || 0}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default Forum;
