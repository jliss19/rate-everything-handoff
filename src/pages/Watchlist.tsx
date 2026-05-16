import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { Bookmark, Trash2, Star } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { getWatchlist, removeFromWatchlist, WatchlistItem } from "@/lib/database";
import { QuickRateDialog, QuickRateItem } from "@/components/QuickRateDialog";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

const Watchlist = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const currentUser = user ? convertFirebaseUser(user) : null;
  const [rateItem, setRateItem] = useState<QuickRateItem | null>(null);

  useEffect(() => {
    if (!currentUser) { navigate("/"); return; }
    setIsLoading(true);
    getWatchlist(currentUser.id)
      .then(setItems)
      .catch(() => toast.error("Failed to load watchlist"))
      .finally(() => setIsLoading(false));
  }, [currentUser?.id]);

  const handleRemove = async (pageid: number) => {
    if (!currentUser) return;
    try {
      await removeFromWatchlist(currentUser.id, pageid);
      setItems((prev) => prev.filter((i) => i.pageid !== pageid));
      toast.success("Removed from watchlist");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="flex items-center gap-2 mb-6">
            <Bookmark className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">My Watchlist</h1>
            <span className="text-muted-foreground text-sm ml-1">({items.length})</span>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <Bookmark className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-medium mb-2">Your watchlist is empty</p>
                <p className="text-sm">Add items from any item page to save them for later.</p>
                <Button className="mt-4" onClick={() => navigate("/")}>Browse items</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.pageid}>
                  <CardContent className="p-4 flex items-center gap-4">
                    {item.thumbnail && (
                      <img src={item.thumbnail} alt={item.title} className="w-14 h-14 object-cover rounded" />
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemove(item.pageid)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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

export default Watchlist;
