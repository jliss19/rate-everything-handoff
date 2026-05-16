import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { List, Plus, Trash2, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { getAllLists, getUserLists, createList, deleteList, UserList } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

const Lists = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [allLists, setAllLists] = useState<UserList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const currentUser = user ? convertFirebaseUser(user) : null;

  useEffect(() => {
    setIsLoading(true);
    getAllLists()
      .then(setAllLists)
      .catch(() => toast.error("Failed to load lists"))
      .finally(() => setIsLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!currentUser) { toast.error("Sign in to create lists"); return; }
    if (!newTitle.trim()) { toast.error("List name required"); return; }
    setCreating(true);
    try {
      const id = await createList(currentUser.id, currentUser.name, newTitle.trim(), newDesc.trim() || undefined);
      setDialogOpen(false);
      setNewTitle("");
      setNewDesc("");
      navigate(`/list/${id}`);
    } catch {
      toast.error("Failed to create list");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (list: UserList) => {
    if (!currentUser) return;
    try {
      await deleteList(list.id, currentUser.id);
      setAllLists((prev) => prev.filter((l) => l.id !== list.id));
      toast.success("List deleted");
    } catch {
      toast.error("Could not delete list");
    }
  };

  const myLists = allLists.filter((l) => l.userId === currentUser?.id);
  const otherLists = allLists.filter((l) => l.userId !== currentUser?.id);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <List className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Lists</h1>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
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
                  <Button onClick={handleCreate} disabled={creating} className="w-full">
                    {creating ? "Creating..." : "Create list"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : (
            <>
              {myLists.length > 0 && (
                <section className="mb-8">
                  <h2 className="text-lg font-semibold mb-3">My lists</h2>
                  <div className="space-y-3">
                    {myLists.map((list) => (
                      <ListCard
                        key={list.id}
                        list={list}
                        canDelete
                        onDelete={() => handleDelete(list)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {otherLists.length > 0 && (
                <section>
                  <h2 className="text-lg font-semibold mb-3">Community lists</h2>
                  <div className="space-y-3">
                    {otherLists.map((list) => (
                      <ListCard key={list.id} list={list} />
                    ))}
                  </div>
                </section>
              )}
              {allLists.length === 0 && (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    <List className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="text-lg font-medium mb-2">No lists yet</p>
                    <p className="text-sm">Be the first to create a curated list.</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

const ListCard = ({
  list,
  canDelete = false,
  onDelete,
}: {
  list: UserList;
  canDelete?: boolean;
  onDelete?: () => void;
}) => {
  const itemCount = Object.keys(list.items || {}).length;
  const previews = Object.values(list.items || {})
    .slice(0, 3)
    .map((i) => i.thumbnail)
    .filter(Boolean) as string[];

  return (
    <Card className="hover:bg-muted/40 transition-colors">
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
            <Link to={`/list/${list.id}`} className="font-semibold hover:underline truncate">
              {list.title}
            </Link>
            {list.category && (() => {
              const catColor = CATEGORIES.find((c) => c.name === list.category)?.color;
              return (
                <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>
                  {list.category}
                </Badge>
              );
            })()}
          </div>
          {list.description && (
            <p className="text-sm text-muted-foreground line-clamp-1">{list.description}</p>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">
            by {list.userName} · {itemCount} item{itemCount !== 1 ? "s" : ""} · {formatRelativeTime(list.updatedAt)}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {canDelete && onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive"
              onClick={(e) => { e.preventDefault(); onDelete(); }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Link to={`/list/${list.id}`}>
            <Button variant="ghost" size="icon">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default Lists;
