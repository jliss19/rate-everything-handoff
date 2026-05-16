import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Users, ChevronRight } from "lucide-react";
import { getFollowingFeed, getItemByPageId, Rating, DatabaseItem } from "@/lib/database";
import { RatingStars } from "@/components/RatingStars";
import { formatRelativeTime, itemUrl } from "@/lib/utils";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";

interface FeedRating extends Rating {
  item?: DatabaseItem;
}

const FollowingFeed = ({ userId, limit = 4 }: { userId: string; limit?: number }) => {
  const [feed, setFeed] = useState<FeedRating[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<TimePeriod>('all');

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    const load = async () => {
      const ratings = await getFollowingFeed(userId, limit, getSince(period));
      const withItems = await Promise.all(
        ratings.map(async (r) => {
          const pageid = parseInt(r.itemId, 10);
          const item = isNaN(pageid) ? undefined : (await getItemByPageId(pageid)) ?? undefined;
          return { ...r, item };
        })
      );
      if (mounted) { setFeed(withItems); setIsLoading(false); }
    };
    load().catch(() => { if (mounted) setIsLoading(false); });
    return () => { mounted = false; };
  }, [userId, period, limit]);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Following</h2>
          </div>
          <Link to="/following" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            View More <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="w-10 h-10 bg-muted rounded shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : feed.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No activity in this period.</p>
        ) : (
          <div className="space-y-3">
            {feed.map((r) => (
              <div key={r.id} className="flex items-start gap-3 border-b border-border pb-3 last:border-0">
                {r.item?.thumbnail ? (
                  <img src={r.item.thumbnail} alt={r.item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                ) : (
                  <div className="w-10 h-10 bg-muted rounded shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted-foreground">
                    <Link to={`/user/${r.userId}`} className="font-medium text-foreground hover:underline">
                      {r.userName || "Someone"}
                    </Link>{" "}
                    rated{" "}
                    <Link to={itemUrl(r.itemId, r.item?.creatorId)} className="font-medium text-foreground hover:underline">
                      {r.item?.title || r.itemId}
                    </Link>
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <RatingStars rating={r.rating} readonly size="sm" />
                    <span className="text-xs text-muted-foreground">{formatRelativeTime(r.timestamp)}</span>
                  </div>
                  {r.review && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{r.review}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FollowingFeed;
