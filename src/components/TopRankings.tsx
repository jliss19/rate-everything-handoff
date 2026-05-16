import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/RatingStars";
import { TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { truncate, itemUrl } from "@/lib/utils";
import { getTopRatedItemsInPeriod, DatabaseItem, ItemStats } from "@/lib/database";
import { Link } from "react-router-dom";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";
import { ChevronRight } from "lucide-react";

export const TopRankings = ({ limit = 5 }: { limit?: number }) => {
  const [items, setItems] = useState<(DatabaseItem & { stats: ItemStats })[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getTopRatedItemsInPeriod(limit, getSince(period))
      .then((data) => { if (mounted) setItems(data); })
      .catch((err) => console.error("Error loading top rated items:", err))
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [period, limit]);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Top Rankings</h2>
          </div>
          <Link to="/top-ranked" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            View More <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: limit }).map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="w-5 h-10 bg-muted rounded shrink-0" />
                <div className="w-10 h-10 bg-muted rounded shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No rated items in this period.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <Link
                key={item.id}
                to={itemUrl(item.pageid, item.creatorId)}
                className="flex items-center gap-3 group"
              >
                <span className="text-lg font-bold text-muted-foreground w-5 shrink-0 text-center">
                  {index + 1}
                </span>
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                ) : (
                  <div className="w-10 h-10 bg-muted rounded shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium group-hover:underline truncate text-card-foreground">
                    {item.title}
                  </p>
                  <div className="flex items-center justify-between mt-0.5">
                    <RatingStars rating={item.stats.averageRating} readonly size="sm" />
                    <Badge variant="secondary" className="text-xs py-0">
                      {item.stats.totalRatings} {item.stats.totalRatings === 1 ? "rating" : "ratings"}
                    </Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
