import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, ThumbsUp, ChevronRight } from "lucide-react";
import { getTopForumsInPeriod, ForumPost } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";

export const DisplayForums = ({ limit = 5 }: { limit?: number }) => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getTopForumsInPeriod(limit, getSince(period))
      .then((data) => { if (mounted) setPosts(data); })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [limit, period]);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Top Forums</h2>
          </div>
          <Link to="/forum?sort=top" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            View More <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No forum posts in this period.</p>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => {
              const catColor = post.category
                ? CATEGORIES.find((c) => c.name === post.category)?.color
                : undefined;
              return (
                <Link
                  to={`/post/${post.id}`}
                  key={post.id}
                  state={{ post }}
                  className="flex items-center gap-3 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium group-hover:underline truncate text-card-foreground">
                        {post.title}
                      </p>
                      {post.category && (
                        <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>
                          {post.category}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {post.userName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {post.likes || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {Object.keys(post.replies || {}).length}
                    </span>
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
