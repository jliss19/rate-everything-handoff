import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { List, ChevronRight } from "lucide-react";
import { getAllLists, UserList } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";

const TopLists = ({ limit = 5 }: { limit?: number }) => {
  const [lists, setLists] = useState<UserList[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getAllLists()
      .then((all) => {
        const sorted = all
          .sort((a, b) => {
            const aCount = Object.keys(a.items || {}).length;
            const bCount = Object.keys(b.items || {}).length;
            if (bCount !== aCount) return bCount - aCount;
            return b.updatedAt - a.updatedAt;
          })
          .slice(0, limit);
        setLists(sorted);
      })
      .finally(() => setIsLoading(false));
  }, [limit]);

  if (!isLoading && lists.length === 0) return null;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <List className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Top Lists</h2>
          </div>
          <Link to="/my-lists" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            View More <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: limit }).map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {lists.map((list) => {
              const itemCount = Object.keys(list.items || {}).length;
              const catColor = list.category
                ? CATEGORIES.find((c) => c.name === list.category)?.color
                : undefined;
              return (
                <Link
                  key={list.id}
                  to={`/list/${list.id}`}
                  className="flex items-center gap-3 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium group-hover:underline truncate text-card-foreground">
                        {list.title}
                      </p>
                      {list.category && (
                        <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>
                          {list.category}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-xs text-muted-foreground">{list.userName}</p>
                      <p className="text-xs text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TopLists;
