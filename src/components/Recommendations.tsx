import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import { getRecommendations, DatabaseItem, ItemStats } from "@/lib/database";
import { RatingStars } from "@/components/RatingStars";
import { itemUrl } from "@/lib/utils";

type RecItem = DatabaseItem & { stats: ItemStats };

const Recommendations = ({ userId, limit = 4 }: { userId: string; limit?: number }) => {
  const [items, setItems] = useState<RecItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getRecommendations(userId, limit)
      .then(setItems)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [userId, limit]);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">Recommended for You</h2>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: limit }).map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="w-10 h-10 bg-muted rounded shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Rate more items to get personalized recommendations.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Link key={item.id} to={itemUrl(item.pageid, item.creatorId)} className="flex items-center gap-3 group">
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                ) : (
                  <div className="w-10 h-10 bg-muted rounded shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium group-hover:underline truncate text-card-foreground">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <RatingStars rating={item.stats.averageRating} readonly size="sm" />
                    <span className="text-xs text-muted-foreground">{item.category}</span>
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

export default Recommendations;
