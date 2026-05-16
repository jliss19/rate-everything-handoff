import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { RatingStars } from "@/components/RatingStars";
import { Users } from "lucide-react";
import {
  getFollowingFeed,
  getFollowingIds,
  getUserProfile,
  getItemByPageId,
  Rating,
  DatabaseItem,
} from "@/lib/database";
import { formatRelativeTime, itemUrl } from "@/lib/utils";
import { PeriodSelector, TimePeriod, getSince } from "@/components/PeriodSelector";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FeedRating = Rating & { item?: DatabaseItem };
type FollowedUser = { id: string; name: string };

const FollowingPage = () => {
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;
  const navigate = useNavigate();

  const [feed, setFeed] = useState<FeedRating[]>([]);
  const [followedUsers, setFollowedUsers] = useState<FollowedUser[]>([]);
  const [period, setPeriod] = useState<TimePeriod>('all');
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Fetch followed user profiles once
  useEffect(() => {
    if (!currentUser) return;
    getFollowingIds(currentUser.id).then(async (ids) => {
      const profiles = await Promise.all(
        ids.map(async (id) => {
          const profile = await getUserProfile(id).catch(() => null);
          return { id, name: profile?.name || "Unknown" };
        })
      );
      setFollowedUsers(profiles.sort((a, b) => a.name.localeCompare(b.name)));
    });
  }, [currentUser?.id]);

  // Fetch feed whenever period changes
  useEffect(() => {
    if (!currentUser) { navigate("/"); return; }
    let mounted = true;
    setLoading(true);
    getFollowingFeed(currentUser.id, 200, getSince(period))
      .then(async (ratings) => {
        const withItems = await Promise.all(
          ratings.map(async (r) => {
            const pageid = parseInt(r.itemId, 10);
            const item = isNaN(pageid) ? undefined : (await getItemByPageId(pageid)) ?? undefined;
            return { ...r, item };
          })
        );
        if (mounted) setFeed(withItems);
      })
      .catch(console.error)
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [currentUser?.id, period]);

  const filtered = useMemo(() =>
    selectedUserId === "all" ? feed : feed.filter((r) => r.userId === selectedUserId),
    [feed, selectedUserId]
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

          {/* Header */}
          <div className="flex items-center gap-3">
            <Users className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Following</h1>
              <p className="text-sm text-muted-foreground">Recent activity from people you follow</p>
            </div>
          </div>

          {/* Filters row */}
          <div className="flex items-center gap-3 flex-wrap">
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger className="w-44 h-8 text-xs">
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All users</SelectItem>
                {followedUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <PeriodSelector value={period} onChange={setPeriod} />
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <p className="font-medium">No activity in this period.</p>
                <p className="text-sm mt-1">
                  {selectedUserId !== "all"
                    ? "This user hasn't rated anything in this period."
                    : "Follow more people to see their ratings here."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filtered.map((r) => (
                <Card key={r.id} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      {r.item?.thumbnail ? (
                        <img src={r.item.thumbnail} alt={r.item.title} className="w-12 h-12 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground">
                          <Link to={`/user/${r.userId}`} className="font-medium text-foreground hover:underline">
                            {r.userName || "Someone"}
                          </Link>{" "}rated{" "}
                          <Link to={itemUrl(r.itemId, r.item?.creatorId)} className="font-medium text-foreground hover:underline">
                            {r.item?.title || r.itemId}
                          </Link>
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <RatingStars rating={r.rating} readonly size="sm" />
                          <span className="text-xs text-muted-foreground">{formatRelativeTime(r.timestamp)}</span>
                        </div>
                        {r.review && (
                          <p className="text-sm text-muted-foreground mt-1.5 line-clamp-3">{r.review}</p>
                        )}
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

export default FollowingPage;
