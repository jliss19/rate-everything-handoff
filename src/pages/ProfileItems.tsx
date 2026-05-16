import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowLeft, Package, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { DatabaseItem, getUserItems, getItemRatingCount } from "@/lib/database";
import { toast } from "sonner";
import { itemUrl } from "@/lib/utils";

interface ItemWithCount extends DatabaseItem { ratingCount?: number; }
type SortMode = "new" | "old" | "top";

const ProfileItems = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [items, setItems] = useState<ItemWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("new");
  const [loadingTop, setLoadingTop] = useState(false);

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    getUserItems(userId)
      .then(setItems)
      .catch(() => toast.error("Failed to load items"))
      .finally(() => setIsLoading(false));
  }, [userId]);

  useEffect(() => {
    if (sort !== "top" || items.length === 0) return;
    setLoadingTop(true);
    Promise.all(
      items.map(async (item) => {
        if (item.ratingCount !== undefined) return item;
        const count = await getItemRatingCount(String(item.pageid)).catch(() => 0);
        return { ...item, ratingCount: count };
      })
    ).then((enriched) => { setItems(enriched); setLoadingTop(false); });
  }, [sort]);

  const filtered = useMemo(() => {
    let list = items.filter((item) =>
      !search || item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase())
    );
    if (sort === "new") list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    else if (sort === "old") list = [...list].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    else if (sort === "top") list = [...list].sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
    return list;
  }, [items, search, sort]);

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
                  <Package className="h-5 w-5 text-primary" />
                  <h1 className="text-xl font-semibold">Items Created {!isLoading && <span className="text-sm text-muted-foreground font-normal">({items.length})</span>}</h1>
                </div>
                <div className="flex items-center gap-2">
                  {(["new", "old", "top"] as SortMode[]).map((s) => (
                    <Button key={s} size="sm" variant={sort === s ? "default" : "outline"} className="capitalize h-7 px-3 text-xs" onClick={() => setSort(s)}>{s}</Button>
                  ))}
                </div>
              </div>
              {items.length > 8 && (
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search items…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>{items.length === 0 ? "No items created yet." : "No results."}</p>
                  {items.length === 0 && <Link to="/CreateItem"><Button variant="outline" size="sm" className="mt-3">Create an Item</Button></Link>}
                </div>
              ) : (
                <div className="space-y-2">
                  {loadingTop && sort === "top" && <p className="text-xs text-muted-foreground text-center pb-2">Loading rating counts…</p>}
                  {filtered.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 border-b border-border pb-3 last:border-0 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                      onClick={() => navigate(itemUrl(item.pageid, item.creatorId))}
                    >
                      {item.thumbnail ? (
                        <img src={item.thumbnail} alt={item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                        {sort === "top" && item.ratingCount !== undefined && (
                          <p className="text-xs text-muted-foreground">{item.ratingCount} rating{item.ratingCount !== 1 ? "s" : ""}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  <Link to="/CreateItem">
                    <Button variant="outline" size="sm" className="mt-3">Create New Item</Button>
                  </Link>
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

export default ProfileItems;
