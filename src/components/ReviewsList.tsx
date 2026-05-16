import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { RatingStars } from "@/components/RatingStars";
import { Star, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getTopReviewsInPeriod, getItemByPageId, Rating, DatabaseItem } from "@/lib/database";
import { truncate, itemUrl } from "@/lib/utils";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";

export const ReviewsList = ({ limit = 4 }: { limit?: number }) => {
  const [reviews, setReviews] = useState<(Rating & { item?: DatabaseItem })[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getTopReviewsInPeriod(limit, getSince(period))
      .then(async (ratings) => {
        const enriched = await Promise.all(
          ratings.map(async (r) => {
            let item: DatabaseItem | null = null;
            try {
              const pageidNum = parseInt(r.itemId, 10);
              if (!isNaN(pageidNum)) item = await getItemByPageId(pageidNum);
            } catch {}
            return { ...r, item } as Rating & { item?: DatabaseItem };
          })
        );
        if (mounted) setReviews(enriched);
      })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [period, limit]);

  const handleClick = (review: Rating & { item?: DatabaseItem }) => {
    const pageid = parseInt(review.itemId, 10);
    const url = itemUrl(pageid, review.item?.creatorId);
    navigate(`${url}#review-${review.id}`);
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Top Reviews</h2>
          </div>
          <Link to="/reviews" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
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
                <div className="w-10 h-10 bg-muted rounded shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No reviews in this period.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <button
                key={review.id || review.timestamp}
                onClick={() => handleClick(review)}
                className="flex items-center gap-3 group w-full text-left"
              >
                {review.item?.thumbnail ? (
                  <img src={review.item.thumbnail} alt={review.item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                ) : (
                  <div className="w-10 h-10 bg-muted rounded shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium group-hover:underline truncate text-card-foreground">
                    {review.item?.title || review.itemId}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {truncate(review.review, 70)}
                  </p>
                  <div className="flex items-center justify-between mt-0.5">
                    <RatingStars rating={review.rating} readonly size="sm" />
                    <span className="text-xs text-muted-foreground">
                      {review.userName || 'Anonymous'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
