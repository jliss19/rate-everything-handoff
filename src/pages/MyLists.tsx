import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { Bookmark, List, Plus, Trash2, Star, Search, Globe, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  getUserLists,
  getWatchlist,
  createList,
  deleteList,
  updateList,
  removeFromWatchlist,
  UserList,
  WatchlistItem,
} from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { QuickRateDialog, QuickRateItem } from "@/components/QuickRateDialog";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

const MyLists = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  const [lists, setLists] = useState<UserList[]>([]);
  const [bookmarks, setBookmarks] = useState<WatchlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newIsPublic, setNewIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  // Delete confirmation
  const [listToDelete, setListToDelete] = useState<UserList | null>(null);

  // Visibility toggle confirmation
  const [visibilityTarget, setVisibilityTarget] = useState<UserList | null>(null);

  // Quick rate
  const [rateItem, setRateItem] = useState<QuickRateItem | null>(null);

  // Search
  const [listSearch, setListSearch] = useState("");
  const [bookmarkSearch, setBookmarkSearch] = useState("");

  useEffect(() => {
    if (!currentUser) { navigate("/"); return; }
    setIsLoading(true);
    Promise.all([getUserLists(currentUser.id), getWatchlist(currentUser.id)])
      .then(([l, b]) => { setLists(l); setBookmarks(b); })
      .catch(() => toast.error("Failed to load your lists"))
      .finally(() => setIsLoading(false));
  }, [currentUser?.id]);

  const handleCreate = async () => {
    if (!currentUser) return;
    if (!newTitle.trim()) { toast.error("List name required"); return; }
    setCreating(true);
    try {
      const id = await createList(
        currentUser.id,
        currentUser.name,
        newTitle.trim(),
        newDesc.trim() || undefined,
        newCategory || undefined,
        newIsPublic
      );
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      setNewCategory("");
      setNewIsPublic(false);
      navigate(`/list/${id}`);
    } catch {
      toast.error("Failed to create list");
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    if (!currentUser || !listToDelete) return;
    try {
      await deleteList(listToDelete.id, currentUser.id);
      setLists((prev) => prev.filter((l) => l.id !== listToDelete.id));
      toast.success("List deleted");
    } catch {
      toast.error("Could not delete list");
    } finally {
      setListToDelete(null);
    }
  };

  const handleRemoveBookmark = async (pageid: number) => {
    if (!currentUser) return;
    try {
      await removeFromWatchlist(currentUser.id, pageid);
      setBookmarks((prev) => prev.filter((b) => b.pageid !== pageid));
      toast.success("Bookmark removed");
    } catch {
      toast.error("Failed to remove bookmark");
    }
  };

  const confirmToggleVisibility = async () => {
    if (!currentUser || !visibilityTarget) return;
    const next = !visibilityTarget.isPublic;
    try {
      await updateList(visibilityTarget.id, currentUser.id, { isPublic: next });
      setLists((prev) => prev.map((l) => l.id === visibilityTarget.id ? { ...l, isPublic: next } : l));
      toast.success(next ? "List is now public" : "List is now private");
    } catch {
      toast.error("Failed to update list visibility");
    } finally {
      setVisibilityTarget(null);
    }
  };

  if (!currentUser) return null;

  const filteredLists = listSearch.trim()
    ? lists.filter((l) =>
        l.title.toLowerCase().includes(listSearch.toLowerCase()) ||
        l.description?.toLowerCase().includes(listSearch.toLowerCase())
      )
    : lists;

  const filteredBookmarks = bookmarkSearch.trim()
    ? bookmarks.filter((b) =>
        b.title.toLowerCase().includes(bookmarkSearch.toLowerCase()) ||
        b.description?.toLowerCase().includes(bookmarkSearch.toLowerCase())
      )
    : bookmarks;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-10">

          {/* ── Lists section ── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <List className="h-5 w-5 text-primary" />
                <h1 className="text-2xl font-bold">My Lists</h1>
                <span className="text-muted-foreground text-sm">({lists.length})</span>
              </div>
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    New List
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create a new list</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-2">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Name</label>
                      <Input
                        placeholder="My favourite films..."
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Description (optional)</label>
                      <Textarea
                        placeholder="What's this list about?"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        rows={3}
                      />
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
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium">Visibility</p>
                      </div>
                      <Button
                        type="button"
                        variant={newIsPublic ? "default" : "outline"}
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setNewIsPublic((v) => !v)}
                      >
                        {newIsPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        {newIsPublic ? "Public" : "Private"}
                      </Button>
                    </div>
                    <Button onClick={handleCreate} disabled={creating} className="w-full">
                      {creating ? "Creating..." : "Create list"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Search bar — only show once lists are loaded and there's more than a few */}
            {!isLoading && lists.length > 2 && (
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search your lists..."
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="pl-9 bg-card border-border"
                />
              </div>
            )}

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : lists.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-muted-foreground">
                  <List className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium mb-1">No lists yet</p>
                  <p className="text-sm">Create a list to organise items you want to share.</p>
                </CardContent>
              </Card>
            ) : filteredLists.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No lists match "{listSearch}"
              </p>
            ) : (
              <div className="space-y-3">
                {filteredLists.map((list) => {
                  const itemCount = Object.keys(list.items || {}).length;
                  const previews = Object.values(list.items || {})
                    .slice(0, 3)
                    .map((i) => i.thumbnail)
                    .filter(Boolean) as string[];
                  const catColor = CATEGORIES.find((c) => c.name === list.category)?.color;
                  return (
                    <div
                      key={list.id}
                      className="group cursor-pointer"
                      onClick={() => navigate(`/list/${list.id}`)}
                    >
                      <Card className="hover:bg-muted/50 transition-colors">
                        <CardContent className="p-4 flex items-center gap-4">
                          <div className="flex -space-x-2 shrink-0">
                            {previews.length > 0 ? (
                              previews.map((src, i) => (
                                <img
                                  key={i}
                                  src={src}
                                  className="w-10 h-10 object-cover rounded border-2 border-background"
                                  alt=""
                                />
                              ))
                            ) : (
                              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                                <List className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold truncate group-hover:underline">{list.title}</p>
                              {list.category && (
                                <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>
                                  {list.category}
                                </Badge>
                              )}
                            </div>
                            {list.description && (
                              <p className="text-sm text-muted-foreground line-clamp-1">{list.description}</p>
                            )}
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {itemCount} item{itemCount !== 1 ? "s" : ""} · updated {formatRelativeTime(list.updatedAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              title={list.isPublic ? "Public — click to make private" : "Private — click to make public"}
                              className={`h-8 w-8 ${list.isPublic ? "text-primary" : "text-muted-foreground"} hover:text-primary`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setVisibilityTarget(list);
                              }}
                            >
                              {list.isPublic ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive shrink-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                setListToDelete(list);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ── Bookmarks section ── */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Bookmark className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold">Bookmarks</h2>
              <span className="text-muted-foreground text-sm">({bookmarks.length})</span>
            </div>

            {!isLoading && bookmarks.length > 2 && (
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search your bookmarks..."
                  value={bookmarkSearch}
                  onChange={(e) => setBookmarkSearch(e.target.value)}
                  className="pl-9 bg-card border-border"
                />
              </div>
            )}

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : bookmarks.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-muted-foreground">
                  <Bookmark className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium mb-1">No bookmarks yet</p>
                  <p className="text-sm">Tap the Bookmark button on any item page to save it here.</p>
                </CardContent>
              </Card>
            ) : filteredBookmarks.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No bookmarks match "{bookmarkSearch}"
              </p>
            ) : (
              <div className="space-y-3">
                {filteredBookmarks.map((item) => (
                  <Card key={item.pageid}>
                    <CardContent className="p-4 flex items-center gap-4">
                      {item.thumbnail && (
                        <img src={item.thumbnail} alt={item.title} className="w-12 h-12 object-cover rounded shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/item/${item.pageid}`}
                          className="font-semibold hover:underline block truncate"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.title}
                        </Link>
                        <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">{item.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">Bookmarked {formatRelativeTime(item.addedAt)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setRateItem({ pageid: item.pageid, title: item.title, description: item.description, thumbnail: item.thumbnail })}
                        >
                          <Star className="h-4 w-4 mr-1" />
                          Rate
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveBookmark(item.pageid)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

        </div>
      </main>

      {/* Delete confirmation */}
      <AlertDialog open={!!listToDelete} onOpenChange={(open) => !open && setListToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{listToDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the list and all {Object.keys(listToDelete?.items || {}).length} item{Object.keys(listToDelete?.items || {}).length !== 1 ? "s" : ""} in it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <QuickRateDialog item={rateItem} open={!!rateItem} onClose={() => setRateItem(null)} />

      {/* Visibility toggle confirmation */}
      <AlertDialog open={!!visibilityTarget} onOpenChange={(open) => !open && setVisibilityTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {visibilityTarget?.isPublic ? "Make list private?" : "Make list public?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {visibilityTarget?.isPublic
                ? `"${visibilityTarget?.title}" will be hidden from your profile and won't appear in community lists.`
                : `"${visibilityTarget?.title}" will be visible on your profile and in community lists.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmToggleVisibility}>
              {visibilityTarget?.isPublic ? "Make Private" : "Make Public"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
    </div>
  );
};

export default MyLists;
