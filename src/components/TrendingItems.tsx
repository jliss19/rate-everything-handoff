import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp } from "lucide-react";
import { getTrendingItems, DatabaseItem, ItemStats } from "@/lib/database";
import { RatingStars } from "@/components/RatingStars";

type TrendingItem = DatabaseItem & { stats: ItemStats; recentCount: number };

const TrendingItems = () => {
  const [items, setItems] = useState<TrendingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getTrendingItems(7, 8)
      .then(setItems)
      .finally(() => setIsLoading(false));
  }, []);

  if (!isLoading && items.length === 0) return null;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">Trending This Week</h2>
        </div>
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
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <Link
                key={item.id}
                to={`/item/${item.pageid}`}
                className="flex items-center gap-3 group"
              >
                <span className="text-lg font-bold text-muted-foreground w-5 shrink-0">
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
                  <div className="flex items-center gap-2 mt-0.5">
                    <RatingStars rating={item.stats.averageRating} readonly size="sm" />
                    <Badge variant="secondary" className="text-xs py-0">
                      +{item.recentCount} this week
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

export default TrendingItems;
