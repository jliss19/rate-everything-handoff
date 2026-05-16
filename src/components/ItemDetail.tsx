import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RatingStars } from "@/components/RatingStars";
import {
  Globe,
  Users,
  Star,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  ThumbsUp,
  ThumbsDown,
  List,
  Plus,
  GitCompareArrows,
} from "lucide-react";
import { WikiItem } from "@/components/SearchResults";
import { useToast } from "@/hooks/use-toast";
import {
  addOrUpdateRating,
  getItemStats,
  getItemRatings,
  getUserRatingForItem,
  addReviewLike,
  removeReviewLike,
  addReviewDislike,
  removeReviewDislike,
  addToWatchlist,
  removeFromWatchlist,
  isInWatchlist,
  getUserLists,
  addItemToList,
  Rating,
  DatabaseItem,
  UserList,
} from "@/lib/database";
import { getSimilarItems } from "@/lib/wikimedia";
import { itemUrl } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser, getAnonymousUser } from "@/lib/user";

interface ItemDetailProps {
  item: DatabaseItem;
  onBack: () => void;
}

export const ItemDetail = ({ item, onBack }: ItemDetailProps) => {
  const [userRating, setUserRating] = useState(0);
  const [review, setReview] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [itemStats, setItemStats] = useState({ averageRating: 0, totalRatings: 0, reviewsCount: 0 });
  const [recentRatings, setRecentRatings] = useState<Rating[]>([]);
  const [existingUserRating, setExistingUserRating] = useState<Rating | null>(null);
  const [isLoadingUserRating, setIsLoadingUserRating] = useState(true);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [similarItems, setSimilarItems] = useState<WikiItem[]>([]);
  const [helpfulLoading, setHelpfulLoading] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  const currentUser = user ? convertFirebaseUser(user) : getAnonymousUser();

  useEffect(() => {
    const loadItemData = async () => {
      try {
        const stats = await getItemStats(item.pageid.toString());
        const reviewsCount = Object.values(stats.ratings || {}).filter(
          (r: Rating) => r.review && String(r.review).trim().length > 0
        ).length;
        setItemStats({ averageRating: stats.averageRating, totalRatings: stats.totalRatings, reviewsCount });
      } catch (error) {
        console.error("Error loading item stats:", error);
      }
    };

    const loadUserRating = async () => {
      try {
        const existingRating = await getUserRatingForItem(item.pageid.toString(), currentUser.id);
        setExistingUserRating(existingRating);
        if (existingRating) {
          setUserRating(existingRating.rating);
          setReview(existingRating.review || "");
        }
      } catch (error) {
        console.error("Error loading user rating:", error);
      } finally {
        setIsLoadingUserRating(false);
      }
    };

    const loadWatchlist = async () => {
      if (user) {
        const inList = await isInWatchlist(currentUser.id, item.pageid);
        setInWatchlist(inList);
      }
    };

    const loadLists = async () => {
      if (user) {
        const lists = await getUserLists(currentUser.id);
        setUserLists(lists);
      }
    };

    const loadSimilar = async () => {
      const similar = await getSimilarItems(item.pageid, 5);
      setSimilarItems(similar);
    };

    const unsubscribe = getItemRatings(item.pageid.toString(), (ratings) => {
      setRecentRatings(ratings.slice(0, 10));
    });

    loadItemData();
    loadUserRating();
    loadWatchlist();
    loadLists();
    loadSimilar();

    return () => { unsubscribe(); };
  }, [item.pageid, user]);

  useEffect(() => {
    if (recentRatings.length === 0) return;
    const hash = window.location.hash;
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [recentRatings]);

  const handleSubmitRating = async () => {
    if (userRating === 0) {
      toast({ title: "Please select a rating", description: "Choose between 1 and 5 stars.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await addOrUpdateRating(
        {
          itemId: item.pageid.toString(),
          rating: userRating,
          review: review.trim() || undefined,
          userId: currentUser.id,
        },
        { pageid: item.pageid, title: item.title, description: item.description, extract: item.extract, thumbnail: item.thumbnail },
        { name: currentUser.name, email: currentUser.email }
      );
      setExistingUserRating({
        id: result.ratingId,
        itemId: item.pageid.toString(),
        rating: userRating,
        review: review.trim() || undefined,
        userId: currentUser.id,
        timestamp: Date.now(),
        userName: currentUser.name,
        userEmail: currentUser.email,
      });
      toast({ title: result.isUpdate ? "Rating updated!" : "Rating submitted!", description: `You rated "${item.title}" ${userRating} star${userRating === 1 ? "" : "s"}.` });
    } catch (error: unknown) {
      toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to submit rating.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWatchlist = async () => {
    if (!user) { toast({ title: "Sign in to use watchlist", variant: "destructive" }); return; }
    setWatchlistLoading(true);
    try {
      if (inWatchlist) {
        await removeFromWatchlist(currentUser.id, item.pageid);
        setInWatchlist(false);
        toast({ title: "Bookmark removed" });
      } else {
        await addToWatchlist(currentUser.id, { pageid: item.pageid, title: item.title, description: item.description, thumbnail: item.thumbnail });
        setInWatchlist(true);
        toast({ title: "Bookmarked" });
      }
    } catch {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setWatchlistLoading(false);
    }
  };

  const handleAddToList = async (listId: string) => {
    try {
      await addItemToList(listId, { pageid: item.pageid, title: item.title, description: item.description, thumbnail: item.thumbnail });
      toast({ title: "Added to list" });
      setListDialogOpen(false);
    } catch {
      toast({ title: "Failed to add to list", variant: "destructive" });
    }
  };

  const handleReviewVote = async (ratingId: string, action: 'like' | 'dislike', rating: Rating) => {
    if (!user) { toast({ title: "Sign in to vote", variant: "destructive" }); return; }
    setHelpfulLoading(ratingId);
    try {
      const hasLiked = !!(rating.reviewLikes?.[currentUser.id]);
      const hasDisliked = !!(rating.reviewDislikes?.[currentUser.id]);
      if (action === 'like') {
        hasLiked ? await removeReviewLike(ratingId, currentUser.id) : await addReviewLike(ratingId, currentUser.id);
      } else {
        hasDisliked ? await removeReviewDislike(ratingId, currentUser.id) : await addReviewDislike(ratingId, currentUser.id);
      }
    } catch {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setHelpfulLoading(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-3xl font-bold mb-2 text-card-foreground break-words">{item.title}</h1>
                  <div className="flex items-center gap-4">
                    <div>
                      <RatingStars rating={itemStats.averageRating} readonly />
                      <div className="text-sm text-muted-foreground mt-4 space-y-1">
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4" />
                          <span>{itemStats.totalRatings} ratings</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          <span>{itemStats.reviewsCount} reviews</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {item.thumbnail && (
                  <img src={item.thumbnail} alt={item.title} className="w-32 h-32 object-cover rounded-lg shrink-0" />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="prose prose-invert max-w-none">
                <p className="text-card-foreground leading-relaxed">{item.extract || item.description}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 items-center">
                {item.creatorName ? (
                  <>
                    <Badge variant="secondary"><Users className="h-3 w-3 mr-1" />{item.creatorName}</Badge>
                    <Badge className="bg-red-500 text-white hover:bg-red-600">Report</Badge>
                  </>
                ) : (
                  <Badge variant="secondary"><Globe className="h-3 w-3 mr-1" />Wikipedia</Badge>
                )}
                <Badge variant="outline">ID: {item.pageid}</Badge>
                {item.category && <Badge variant="secondary">{item.category}</Badge>}
              </div>
              {/* Action bar */}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleWatchlist}
                  disabled={watchlistLoading}
                >
                  {inWatchlist ? (
                    <><BookmarkCheck className="h-4 w-4 mr-1 text-primary" />Bookmarked</>
                  ) : (
                    <><Bookmark className="h-4 w-4 mr-1" />Bookmark</>
                  )}
                </Button>

                {user && (
                  <Dialog open={listDialogOpen} onOpenChange={setListDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <List className="h-4 w-4 mr-1" />
                        Add to List
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add to list</DialogTitle>
                      </DialogHeader>
                      {userLists.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground">
                          <p className="mb-3">You have no lists yet.</p>
                          <Button onClick={() => navigate("/my-lists")}>Create a list</Button>
                        </div>
                      ) : (
                        <div className="space-y-2 mt-2">
                          {userLists.map((list) => (
                            <button
                              key={list.id}
                              className="w-full text-left px-4 py-3 rounded border border-border hover:bg-muted transition-colors"
                              onClick={() => handleAddToList(list.id)}
                            >
                              <p className="font-medium">{list.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {Object.keys(list.items || {}).length} items
                              </p>
                            </button>
                          ))}
                          <Button variant="ghost" className="w-full mt-2" onClick={() => navigate("/my-lists")}>
                            <Plus className="h-4 w-4 mr-1" />
                            New list
                          </Button>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/compare?a=${item.pageid}`)}
                >
                  <GitCompareArrows className="h-4 w-4 mr-1" />
                  Compare
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Reviews */}
          <Card className="bg-card border-border">
            <CardHeader>
              <h3 className="text-lg font-semibold text-card-foreground">Reviews</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm">
                {recentRatings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No reviews yet. Be the first to review this item!</p>
                  </div>
                ) : (
                  recentRatings.map((rating) => {
                    const likeCount = Object.keys(rating.reviewLikes || {}).length;
                    const dislikeCount = Object.keys(rating.reviewDislikes || {}).length;
                    const hasLiked = !!(rating.reviewLikes?.[currentUser.id]);
                    const hasDisliked = !!(rating.reviewDislikes?.[currentUser.id]);
                    const isOwnReview = rating.userId === currentUser.id;
                    return (
                      <div key={rating.id} id={`review-${rating.id}`} className="border-b border-border pb-4 last:border-b-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <RatingStars rating={rating.rating} readonly size="sm" />
                            {!isOwnReview ? (
                              <Link
                                to={`/user/${rating.userId}`}
                                className="text-sm font-medium text-card-foreground hover:underline"
                              >
                                {rating.userName || "Anonymous"}
                              </Link>
                            ) : (
                              <span className="text-sm font-medium text-card-foreground">You</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`text-xs gap-1 h-7 px-2 ${hasLiked ? "text-green-600" : "text-muted-foreground"}`}
                              onClick={() => handleReviewVote(rating.id!, 'like', rating)}
                              disabled={helpfulLoading === rating.id || isOwnReview}
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              {likeCount > 0 && likeCount}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`text-xs gap-1 h-7 px-2 ${hasDisliked ? "text-red-500" : "text-muted-foreground"}`}
                              onClick={() => handleReviewVote(rating.id!, 'dislike', rating)}
                              disabled={helpfulLoading === rating.id || isOwnReview}
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                              {dislikeCount > 0 && dislikeCount}
                            </Button>
                          </div>
                        </div>
                        {rating.review && (
                          <p className="text-muted-foreground text-sm mt-1">{rating.review}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Similar items */}
          {similarItems.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <h3 className="text-lg font-semibold text-card-foreground">Similar Items</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {similarItems.map((si) => (
                    <Link
                      key={si.pageid}
                      to={itemUrl(si.pageid, si.creatorId)}
                      className="flex items-center gap-3 group"
                    >
                      {si.thumbnail && (
                        <img src={si.thumbnail} alt={si.title} className="w-10 h-10 object-cover rounded shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium group-hover:underline truncate">{si.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{si.description}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <h3 className="text-xl font-semibold text-card-foreground">
                {existingUserRating ? "Update Your Rating" : "Rate This Item"}
              </h3>
              {existingUserRating && (
                <p className="text-sm text-muted-foreground">
                  You previously rated this {existingUserRating.rating} star{existingUserRating.rating === 1 ? "" : "s"}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingUserRating ? (
                <div className="text-center py-4 text-muted-foreground">Loading your rating...</div>
              ) : (
                <>
                  <div>
                    <label className="text-sm font-medium text-card-foreground mb-2 block">Overall Rating</label>
                    <RatingStars rating={userRating} onRatingChange={setUserRating} size="lg" />
                  </div>


                  <div>
                    <label className="text-sm font-medium text-card-foreground mb-2 block">Review (Optional)</label>
                    <Textarea
                      placeholder="Share your thoughts..."
                      value={review}
                      onChange={(e) => setReview(e.target.value)}
                      className="bg-background border-border"
                      rows={4}
                      maxLength={1000}
                    />
                    <div className="text-xs text-muted-foreground mt-1">{review.length}/1000</div>
                  </div>

                  <Button onClick={handleSubmitRating} disabled={isSubmitting || userRating === 0} className="w-full">
                    {isSubmitting
                      ? existingUserRating ? "Updating..." : "Submitting..."
                      : existingUserRating ? "Update Rating" : "Submit Rating"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
