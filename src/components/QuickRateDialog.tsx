import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RatingStars } from "@/components/RatingStars";
import {
  addRating,
  updateRating,
  getUserRatingForItem,
  Rating,
} from "@/lib/database";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { toast } from "sonner";

export interface QuickRateItem {
  pageid: number;
  title: string;
  description: string;
  thumbnail?: string;
}

interface QuickRateDialogProps {
  item: QuickRateItem | null;
  open: boolean;
  onClose: () => void;
}

export const QuickRateDialog = ({ item, open, onClose }: QuickRateDialogProps) => {
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  const [stars, setStars] = useState(0);
  const [review, setReview] = useState("");
  const [existingRating, setExistingRating] = useState<Rating | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!open || !item || !currentUser) return;
    setChecking(true);
    getUserRatingForItem(String(item.pageid), currentUser.id)
      .then((r) => {
        setExistingRating(r);
        setStars(r?.rating ?? 0);
        setReview(r?.review ?? "");
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [open, item?.pageid, currentUser?.id]);

  const handleClose = () => {
    setStars(0);
    setReview("");
    setExistingRating(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!currentUser) { toast.error("Sign in to rate"); return; }
    if (!item || stars === 0) { toast.error("Please select a star rating"); return; }
    setLoading(true);
    try {
      if (existingRating?.id) {
        await updateRating(
          existingRating.id,
          { rating: stars, review: review.trim() || undefined },
          currentUser.id
        );
        toast.success("Rating updated!");
      } else {
        await addRating(
          {
            itemId: String(item.pageid),
            rating: stars,
            review: review.trim() || undefined,
            userId: currentUser.id,
          },
          {
            pageid: item.pageid,
            title: item.title,
            description: item.description,
            extract: item.description,
            thumbnail: item.thumbnail,
          },
          {
            name: currentUser.isAnonymous ? "Anonymous" : currentUser.name,
            email: currentUser.email,
          }
        );
        toast.success("Rating submitted!");
      }
      handleClose();
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit rating");
    } finally {
      setLoading(false);
    }
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{existingRating ? "Update your rating" : "Rate this item"}</DialogTitle>
        </DialogHeader>

        {checking ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : (
          <div className="space-y-4 mt-1">
            <div className="flex items-center gap-3">
              {item.thumbnail && (
                <img src={item.thumbnail} alt={item.title} className="w-12 h-12 object-cover rounded shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Your rating</p>
              <RatingStars rating={stars} onRatingChange={setStars} size="lg" />
            </div>

            <div>
              <p className="text-sm font-medium mb-1">Review <span className="text-muted-foreground font-normal">(optional)</span></p>
              <Textarea
                placeholder="Write your thoughts..."
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={4}
                maxLength={1000}
                className="bg-background border-border"
              />
              <p className="text-xs text-muted-foreground mt-1 text-right">{review.length}/1000</p>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={loading || stars === 0}>
                {loading ? "Submitting..." : existingRating ? "Update" : "Submit"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
