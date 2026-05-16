import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/RatingStars";
import { Star } from "lucide-react";
import { getTopReviewsInPeriod, getItemByPageId, Rating, DatabaseItem } from "@/lib/database";
import { truncate } from "@/lib/utils";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";

type EnrichedRating = Rating & { item?: DatabaseItem };

const ReviewsPage = () => {
  const [reviews, setReviews] = useState<EnrichedRating[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('day');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getTopReviewsInPeriod(50, getSince(period))
      .then(async (ratings) => {
        const enriched = await Promise.all(
          ratings.map(async (r) => {
            let item: DatabaseItem | null = null;
            try {
              const pageid = parseInt(r.itemId, 10);
              if (!isNaN(pageid)) item = await getItemByPageId(pageid);
            } catch {}
            return { ...r, item } as EnrichedRating;
          })
        );
        if (mounted) setReviews(enriched);
      })
      .catch(console.error)
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [period]);

  const handleClick = (review: EnrichedRating) => {
    const prefix = review.item?.creatorId ? `/item/USER${review.itemId}` : `/item/${review.itemId}`;
    navigate(`${prefix}#review-${review.id}`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Star className="h-7 w-7 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Top Reviews</h1>
                <p className="text-sm text-muted-foreground">Highest rated community reviews</p>
              </div>
            </div>
            <PeriodSelector value={period} onChange={setPeriod} />
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : reviews.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <p className="font-medium">No reviews in this period.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <Card
                  key={review.id || review.timestamp}
                  className="hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => handleClick(review)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      {review.item?.thumbnail ? (
                        <img src={review.item.thumbnail} alt={review.item.title} className="w-12 h-12 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{review.item?.title || review.itemId}</p>
                            {review.item?.category && (
                              <Badge variant="outline" className="text-xs">{review.item.category}</Badge>
                            )}
                          </div>
                          <RatingStars rating={review.rating} readonly size="sm" />
                        </div>
                        {review.item?.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{truncate(review.item.description, 80)}</p>
                        )}
                        {review.review && (
                          <p className="text-sm text-foreground mt-2">{review.review}</p>
                        )}
                        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                          <span className="font-medium">{review.userName || 'Anonymous'}</span>
                          <span>{review.timestamp ? new Date(review.timestamp).toLocaleDateString() : ''}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ReviewsPage;
