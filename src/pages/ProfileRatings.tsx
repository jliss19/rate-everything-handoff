import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowLeft, Star, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { Rating, DatabaseItem, getUserRatingsRealtime, getItemByPageId, getItemRatingCount } from "@/lib/database";
import { RatingStars } from "@/components/RatingStars";
import { formatRelativeTime } from "@/lib/utils";

interface RatingWithItem extends Rating { item?: DatabaseItem; ratingCount?: number; }
type SortMode = "new" | "old" | "top";

const ProfileRatings = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [ratings, setRatings] = useState<RatingWithItem[]>([]);
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("new");
  const [loadingTop, setLoadingTop] = useState(false);

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    let active = true;
    const unsub = getUserRatingsRealtime(userId, (userRatings) => {
      if (!active) return;
      Promise.all(
        userRatings.map(async (r) => {
          const pageid = parseInt(r.itemId, 10);
          if (isNaN(pageid)) return r;
          const item = await getItemByPageId(pageid).catch(() => undefined);
          return { ...r, item: item ?? undefined };
        })
      ).then((enriched) => { if (active) { setRatings(enriched); setIsLoading(false); } });
    });
    return () => { active = false; unsub(); };
  }, [userId]);

  useEffect(() => {
    if (sort !== "top" || ratings.length === 0) return;
    setLoadingTop(true);
    Promise.all(
      ratings.map(async (r) => {
        if (r.ratingCount !== undefined) return r;
        const count = await getItemRatingCount(r.itemId).catch(() => 0);
        return { ...r, ratingCount: count };
      })
    ).then((enriched) => { setRatings(enriched); setLoadingTop(false); });
  }, [sort]);

  const toggleReview = (id: string | undefined) => {
    if (!id) return;
    setExpandedReviews((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  const filtered = useMemo(() => {
    let list = ratings.filter((r) =>
      !search || r.item?.title?.toLowerCase().includes(search.toLowerCase())
    );
    if (sort === "new") list = [...list].sort((a, b) => b.timestamp - a.timestamp);
    else if (sort === "old") list = [...list].sort((a, b) => a.timestamp - b.timestamp);
    else if (sort === "top") list = [...list].sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
    return list;
  }, [ratings, search, sort]);

  const avgRating = ratings.length > 0 ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Button variant="ghost" className="-ml-2 mb-4" onClick={() => navigate(`/user/${userId}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />Back to profile
          </Button>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" />
                  <h1 className="text-xl font-semibold">
                    Ratings
                    {ratings.length > 0 && <span className="ml-2 text-sm text-muted-foreground font-normal">({ratings.length} · avg {avgRating.toFixed(1)} ★)</span>}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  {(["new", "old", "top"] as SortMode[]).map((s) => (
                    <Button key={s} size="sm" variant={sort === s ? "default" : "outline"} className="capitalize h-7 px-3 text-xs" onClick={() => setSort(s)}>{s}</Button>
                  ))}
                </div>
              </div>
              {ratings.length > 8 && (
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search ratings…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Star className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>{ratings.length === 0 ? "No ratings yet." : "No results."}</p>
                  {ratings.length === 0 && <Link to="/"><Button variant="outline" size="sm" className="mt-3">Start Rating</Button></Link>}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {loadingTop && sort === "top" && <p className="col-span-2 text-xs text-muted-foreground text-center pb-2">Loading rating counts…</p>}
                  {filtered.map((r) => (
                    <div key={r.id} className="flex items-start gap-3 border border-border rounded-md p-3">
                      {r.item?.thumbnail ? (
                        <img src={r.item.thumbnail} alt={r.item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {r.item ? (
                            <Link to={`/item/${r.itemId}`} className="font-medium hover:underline truncate">{r.item.title}</Link>
                          ) : (
                            <span className="font-medium text-muted-foreground">Unknown item</span>
                          )}
                          <RatingStars rating={r.rating} readonly size="sm" />
                          {r.item?.category && <Badge variant="outline" className="text-xs">{r.item.category}</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <p className="text-xs text-muted-foreground">{formatRelativeTime(r.timestamp)}</p>
                          {sort === "top" && r.ratingCount !== undefined && (
                            <p className="text-xs text-muted-foreground">{r.ratingCount} rating{r.ratingCount !== 1 ? "s" : ""} total</p>
                          )}
                          {r.review && (
                            <button type="button" className="text-xs text-primary hover:underline" onClick={() => toggleReview(r.id)}>
                              {r.id && expandedReviews.has(r.id) ? "Hide review" : "See review"}
                            </button>
                          )}
                        </div>
                        {r.id && expandedReviews.has(r.id) && r.review && (
                          <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{r.review}</p>
                        )}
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

export default ProfileRatings;
