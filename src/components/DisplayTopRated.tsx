import { RatingStars } from "@/components/RatingStars";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getTopRatedItems, DatabaseItem, ItemStats } from "@/lib/database";

type RankedItem = DatabaseItem & { stats: ItemStats; weightedRating: number };

export const DisplayTopRated = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<RankedItem[]>([]);

  useEffect(() => {
    getTopRatedItems().then(setItems).catch(() => {});
  }, []);

  return (
    <div className="grid gap-3">
      {items.map((item, idx) => (
        <Card
          key={item.id}
          className="bg-card border-border hover:border-primary transition-colors cursor-pointer"
          onClick={() => navigate(`/item/${item.pageid}`)}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="text-2xl font-bold text-primary w-8 shrink-0 text-center">
                {idx + 1}
              </div>
              {item.thumbnail && (
                <img src={item.thumbnail} alt={item.title} className="w-10 h-10 object-cover rounded shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{item.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-1">{item.description}</p>
              </div>
              <div className="text-right shrink-0">
                <RatingStars rating={item.stats.averageRating} readonly size="sm" />
                <p className="text-xs text-muted-foreground mt-1">
                  {item.stats.averageRating.toFixed(1)} avg · {item.stats.totalRatings} {item.stats.totalRatings === 1 ? "rating" : "ratings"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
