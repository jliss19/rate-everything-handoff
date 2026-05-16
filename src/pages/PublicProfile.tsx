import SEOHead from "@/components/SEOHead";
import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { UserPlus, UserMinus, Star, MessageCircle, CornerDownRight, Package, List, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  getUserProfile,
  getUserRatings,
  getUserForumPosts,
  getUserForumReplies,
  getUserItems,
  getItemByPageId,
  followUser,
  unfollowUser,
  isFollowing,
  getFollowerCount,
  getFollowingCount,
  getPublicListsByUser,
  Rating,
  DatabaseItem,
  UserProfile,
  ForumPost,
  UserList,
  PrivacySettings,
  DEFAULT_PRIVACY,
} from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { RatingStars } from "@/components/RatingStars";
import { formatRelativeTime, itemUrl } from "@/lib/utils";
import { toast } from "sonner";

interface RatingWithItem extends Rating { item?: DatabaseItem; }

const RATINGS_LIMIT = 6;
const LISTS_LIMIT = 3;
const ITEMS_LIMIT = 3;
const POSTS_LIMIT = 3;
const COMMENTS_LIMIT = 3;

const PublicProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ratings, setRatings] = useState<RatingWithItem[]>([]);
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [replies, setReplies] = useState<ForumPost[]>([]);
  const [userItems, setUserItems] = useState<DatabaseItem[]>([]);
  const [publicLists, setPublicLists] = useState<UserList[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [following, setFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    setIsLoading(true);
    Promise.all([
      getUserProfile(userId),
      getUserRatings(userId),
      getUserForumPosts(userId),
      getUserForumReplies(userId),
      getUserItems(userId),
      getFollowerCount(userId),
      getFollowingCount(userId),
      getPublicListsByUser(userId),
    ]).then(async ([prof, userRatings, userPosts, userReplies, items, fc, fwc, lists]) => {
      setProfile(prof);
      if (prof?.privacySettings) setPrivacy({ ...DEFAULT_PRIVACY, ...prof.privacySettings });
      setPosts(userPosts);
      setReplies(userReplies);
      setUserItems(items);
      setFollowerCount(fc);
      setFollowingCount(fwc);
      setPublicLists(lists);
      if (currentUser) setFollowing(await isFollowing(currentUser.id, userId).catch(() => false));
      const ratingsWithItems = await Promise.all(
        userRatings.map(async (r) => {
          const pageid = parseInt(r.itemId, 10);
          const item = isNaN(pageid) ? undefined : (await getItemByPageId(pageid).catch(() => undefined)) ?? undefined;
          return { ...r, item };
        })
      );
      setRatings(ratingsWithItems);
    }).catch(() => toast.error("Failed to load profile"))
      .finally(() => setIsLoading(false));
  }, [userId, currentUser?.id]);

  const handleFollow = async () => {
    if (!currentUser) { toast.error("Sign in to follow users"); return; }
    setFollowLoading(true);
    try {
      if (following) {
        await unfollowUser(currentUser.id, userId!);
        setFollowing(false);
        setFollowerCount((c) => Math.max(0, c - 1));
      } else {
        await followUser(currentUser.id, userId!);
        setFollowing(true);
        setFollowerCount((c) => c + 1);
      }
    } catch {
      toast.error("Failed to update follow status");
    } finally {
      setFollowLoading(false);
    }
  };

  const toggleReview = (id: string | undefined) => {
    if (!id) return;
    setExpandedReviews((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">User not found.</p>
        </main>
      </div>
    );
  }

  const avgRating = ratings.length > 0 ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : 0;
  const recentRatings = ratings.slice(0, RATINGS_LIMIT);
  const recentPosts = posts.slice(0, POSTS_LIMIT);
  const recentReplies = replies.slice(0, COMMENTS_LIMIT);
  const recentItems = userItems.slice(0, ITEMS_LIMIT);
  const recentLists = publicLists.slice(0, LISTS_LIMIT);

  const profileJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: profile.name,
    url: `https://rateeverything-8a8f0.web.app/user/${userId}`,
    mainEntity: {
      "@type": "Person",
      name: profile.name,
      ...(profile.photoURL ? { image: profile.photoURL } : {}),
    },
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={profile.name}
        description={profile.profileDescription || `View ${profile.name}'s ratings, reviews, and lists on RateEverything.`}
        image={profile.photoURL}
        url={`/user/${userId}`}
        type="profile"
        jsonLd={profileJsonLd}
      />
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

          {/* Profile header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={profile.photoURL} />
                  <AvatarFallback className="text-2xl">{profile.name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h1 className="text-2xl font-bold">{profile.name}</h1>
                      {profile.profileDescription && (
                        <p className="text-muted-foreground mt-1">{profile.profileDescription}</p>
                      )}
                    </div>
                    {currentUser && (
                      <Button variant={following ? "outline" : "default"} onClick={handleFollow} disabled={followLoading} className="ml-4">
                        {following ? <><UserMinus className="mr-2 h-4 w-4" />Unfollow</> : <><UserPlus className="mr-2 h-4 w-4" />Follow</>}
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                    <span><strong className="text-foreground">{followerCount}</strong> followers</span>
                    <span><strong className="text-foreground">{followingCount}</strong> following</span>
                    <button onClick={() => navigate(`/user/${userId}/ratings`)} className="hover:text-foreground transition-colors"><strong className="text-foreground">{ratings.length}</strong> ratings</button>
                    <button onClick={() => navigate(`/user/${userId}/posts`)} className="hover:text-foreground transition-colors"><strong className="text-foreground">{posts.length}</strong> posts</button>
                    <button onClick={() => navigate(`/user/${userId}/comments`)} className="hover:text-foreground transition-colors"><strong className="text-foreground">{replies.length}</strong> comments</button>
                    <button onClick={() => navigate(`/user/${userId}/items`)} className="hover:text-foreground transition-colors"><strong className="text-foreground">{userItems.length}</strong> items</button>
                    <span><strong className="text-foreground">{publicLists.length}</strong> lists</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Ratings — full width */}
          {privacy.showRatings && <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">
                    Recent Ratings
                  </h2>
                </div>
                <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate(`/user/${userId}/ratings`)}>
                  View more <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {ratings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Star className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">No ratings yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recentRatings.map((r) => (
                    <div key={r.id} className="flex items-start gap-3 border border-border rounded-md p-3">
                      {r.item?.thumbnail ? (
                        <img src={r.item.thumbnail} alt={r.item.title} className="w-10 h-10 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {r.item ? (
                            <Link to={`/item/${r.itemId}`} className="font-medium hover:underline truncate">{r.item.title}</Link>
                          ) : (
                            <span className="font-medium text-muted-foreground">Unknown item</span>
                          )}
                          <RatingStars rating={r.rating} readonly size="sm" />
                          {r.item?.category && <Badge variant="outline" className="text-xs">{r.item.category}</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs text-muted-foreground">{formatRelativeTime(r.timestamp)}</p>
                          {r.review && (
                            <button type="button" className="text-xs text-primary hover:underline" onClick={() => toggleReview(r.id)}>
                              {r.id && expandedReviews.has(r.id) ? "Hide review" : "See review"}
                            </button>
                          )}
                        </div>
                        {r.id && expandedReviews.has(r.id) && r.review && (
                          <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{r.review}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>}

          {/* Lists + Items Created — side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {privacy.showBookmarks && <Card className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <List className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Lists</h2>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate(`/user/${userId}/lists`)}>
                    View more <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {publicLists.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <List className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No public lists yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentLists.map((list) => {
                      const itemCount = Object.keys(list.items || {}).length;
                      const previews = Object.values(list.items || {}).slice(0, 3).map((i) => i.thumbnail).filter(Boolean) as string[];
                      const catColor = CATEGORIES.find((c) => c.name === list.category)?.color;
                      return (
                        <div
                          key={list.id}
                          className="flex items-center gap-3 border-b border-border pb-2 last:border-0 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                          onClick={() => navigate(`/list/${list.id}`)}
                        >
                          <div className="flex -space-x-2 shrink-0">
                            {previews.length > 0 ? previews.map((src, i) => (
                              <img key={i} src={src} className="w-7 h-7 object-cover rounded border-2 border-background" alt="" />
                            )) : (
                              <div className="w-7 h-7 rounded bg-muted flex items-center justify-center">
                                <List className="h-3 w-3 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm truncate">{list.title}</span>
                              {list.category && <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>{list.category}</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">{itemCount} item{itemCount !== 1 ? "s" : ""}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>}

            {privacy.showItems && <Card className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Items Created</h2>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate(`/user/${userId}/items`)}>
                    View more <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {userItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No items created yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 border-b border-border pb-2 last:border-0 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                        onClick={() => navigate(itemUrl(item.pageid, item.creatorId))}
                      >
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt={item.title} className="w-8 h-8 object-cover rounded shrink-0" />
                        ) : (
                          <div className="w-8 h-8 rounded bg-muted shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{item.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>}
          </div>

          {/* Posts + Comments — side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {privacy.showPosts && <Card className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Recent Posts</h2>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate(`/user/${userId}/posts`)}>
                    View more <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {posts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No posts yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentPosts.map((p) => (
                      <div key={p.id} className="border-b border-border pb-2 last:border-0">
                        <Link to={`/post/${p.id}`} className="font-medium hover:underline text-sm">{p.title}</Link>
                        {p.post && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.post}</p>}
                        <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(p.createdAt || 0)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>}

            {privacy.showComments && <Card className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CornerDownRight className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Recent Comments</h2>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate(`/user/${userId}/comments`)}>
                    View more <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {replies.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CornerDownRight className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No comments yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentReplies.map((r) => (
                      <div key={r.id} className="border-b border-border pb-3 last:border-0">
                        <p className="text-xs text-muted-foreground mb-1">on "{r.title}"</p>
                        <p className="text-sm text-foreground line-clamp-2">{r.post}</p>
                        <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(r.createdAt || 0)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>}
          </div>

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PublicProfile;
