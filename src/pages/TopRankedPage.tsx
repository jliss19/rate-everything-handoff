import SEOHead from "@/components/SEOHead";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/RatingStars";
import { TrendingUp } from "lucide-react";
import { getTopRatedItemsInPeriod, DatabaseItem, ItemStats } from "@/lib/database";
import { truncate, itemUrl } from "@/lib/utils";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";

type RankedItem = DatabaseItem & { stats: ItemStats; weightedRating: number };

const TopRankedPage = () => {
  const [items, setItems] = useState<RankedItem[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('day');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getTopRatedItemsInPeriod(100, getSince(period))
      .then((data) => { if (mounted) setItems(data as RankedItem[]); })
      .catch(console.error)
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [period]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Top Rankings"
        description="Browse the top 100 highest rated items on RateEverything, ranked by community ratings across movies, music, games, books, and more."
        url="/top-ranked"
      />
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-7 w-7 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Top Rankings</h1>
                <p className="text-sm text-muted-foreground">Top 100 highest rated items</p>
              </div>
            </div>
            <PeriodSelector value={period} onChange={setPeriod} />
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <p className="font-medium">No rated items in this period.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {items.map((item, index) => (
                <Link key={item.id} to={itemUrl(item.pageid, item.creatorId)}>
                  <Card className="hover:border-primary/40 transition-colors cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <span className="text-lg font-bold text-muted-foreground w-8 shrink-0 text-right">
                          {index + 1}
                        </span>
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt={item.title} className="w-12 h-12 object-cover rounded shrink-0" />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{item.title}</p>
                            {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{truncate(item.description, 100)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <RatingStars rating={item.stats.averageRating} readonly size="sm" />
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.stats.totalRatings} {item.stats.totalRatings === 1 ? "rating" : "ratings"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TopRankedPage;
