import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { List, Trash2, Star, ArrowLeft, Globe, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { getList, removeItemFromList, UserList, UserListItem } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { QuickRateDialog, QuickRateItem } from "@/components/QuickRateDialog";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

const ListDetail = () => {
  const { listId } = useParams<{ listId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [list, setList] = useState<UserList | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const currentUser = user ? convertFirebaseUser(user) : null;
  const isOwner = list?.userId === currentUser?.id;

  const [rateItem, setRateItem] = useState<QuickRateItem | null>(null);

  useEffect(() => {
    if (!listId) { navigate("/my-lists"); return; }
    setIsLoading(true);
    getList(listId)
      .then((l) => { if (!l) navigate("/my-lists"); else setList(l); })
      .catch(() => toast.error("Failed to load list"))
      .finally(() => setIsLoading(false));
  }, [listId]);

  const handleRemove = async (pageid: number) => {
    if (!list) return;
    try {
      await removeItemFromList(list.id, pageid);
      setList((prev) =>
        prev
          ? { ...prev, items: Object.fromEntries(Object.entries(prev.items).filter(([k]) => k !== String(pageid))) }
          : prev
      );
      toast.success("Removed from list");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </main>
      </div>
    );
  }

  if (!list) return null;

  const items = Object.values(list.items || {}).sort((a, b) => b.addedAt - a.addedAt);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Button variant="ghost" className="mb-4 -ml-2" onClick={() => navigate("/my-lists")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            All lists
          </Button>

          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <List className="h-8 w-8 text-primary mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-bold">{list.title}</h1>
                    {list.category && (() => {
                      const catColor = CATEGORIES.find((c) => c.name === list.category)?.color;
                      return (
                        <Badge variant="outline" className={`text-xs ${catColor ?? ""}`}>
                          {list.category}
                        </Badge>
                      );
                    })()}
                    <Badge variant="outline" className="text-xs gap-1">
                      {list.isPublic
                        ? <><Globe className="h-3 w-3" />Public</>
                        : <><Lock className="h-3 w-3" />Private</>
                      }
                    </Badge>
                  </div>
                  {list.description && (
                    <p className="text-muted-foreground mt-1">{list.description}</p>
                  )}
                  <p className="text-sm text-muted-foreground mt-2">
                    by{" "}
                    <Link to={`/user/${list.userId}`} className="hover:underline font-medium text-foreground">
                      {list.userName}
                    </Link>{" "}
                    · {items.length} item{items.length !== 1 ? "s" : ""} · updated {formatRelativeTime(list.updatedAt)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {items.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <p>This list has no items yet.</p>
                {isOwner && (
                  <p className="text-sm mt-2">Add items from any item page using the "Add to List" button.</p>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.pageid}>
                  <CardContent className="p-4 flex items-center gap-4">
                    {item.thumbnail && (
                      <img src={item.thumbnail} alt={item.title} className="w-14 h-14 object-cover rounded shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <Link to={`/item/${item.pageid}`} className="font-semibold hover:underline block truncate">
                        {item.title}
                      </Link>
                      <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">{item.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">Added {formatRelativeTime(item.addedAt)}</p>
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
                      {isOwner && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemove(item.pageid)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <QuickRateDialog item={rateItem} open={!!rateItem} onClose={() => setRateItem(null)} />
      <Footer />
    </div>
  );
};

export default ListDetail;
