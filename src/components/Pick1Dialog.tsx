import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Shuffle, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { getUserRatings, getItemByPageId, Rating, DatabaseItem } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { RatingStars } from "@/components/RatingStars";

interface PickItem { rating: Rating; item: DatabaseItem; }
type Step = "loading" | "category" | "picking" | "insufficient";

interface Props { open: boolean; onClose: () => void; }

const Pick1Dialog = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [step, setStep] = useState<Step>("loading");
  const [allItems, setAllItems] = useState<PickItem[]>([]);
  const [pool, setPool] = useState<PickItem[]>([]);
  const [pair, setPair] = useState<[PickItem, PickItem] | null>(null);
  const [selectedCat, setSelectedCat] = useState<string>("all");

  useEffect(() => {
    if (!open || !currentUser) return;
    setStep("loading");
    setAllItems([]);
    setPair(null);

    getUserRatings(currentUser.id).then(async (ratings) => {
      const resolved = await Promise.all(
        ratings.map(async (r) => {
          const pageid = parseInt(r.itemId, 10);
          if (isNaN(pageid)) return null;
          const item = await getItemByPageId(pageid).catch(() => null);
          return item ? { rating: r, item } : null;
        })
      );
      const valid = resolved.filter(Boolean) as PickItem[];
      setAllItems(valid);
      setStep(valid.length >= 2 ? "category" : "insufficient");
    }).catch(() => setStep("insufficient"));
  }, [open, currentUser?.id]);

  const availableCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    allItems.forEach((p) => { if (p.item.category) counts[p.item.category] = (counts[p.item.category] || 0) + 1; });
    return Object.keys(counts).filter((c) => counts[c] >= 2);
  }, [allItems]);

  const pickNext = useCallback((currentPool: PickItem[]) => {
    if (currentPool.length < 2) return;
    const shuffled = [...currentPool].sort(() => Math.random() - 0.5);
    setPair([shuffled[0], shuffled[1]]);
  }, []);

  const handleCategorySelect = (cat: string) => {
    setSelectedCat(cat);
    const filtered = cat === "all" ? allItems : allItems.filter((p) => p.item.category === cat);
    setPool(filtered);
    pickNext(filtered);
    setStep("picking");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Panel */}
      <div className="relative z-10 bg-card rounded-lg shadow-xl w-full max-w-lg mx-4 p-6">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {step === "loading" && (
          <div className="flex flex-col items-center py-12 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Loading your ratings…</p>
          </div>
        )}

        {step === "insufficient" && (
          <div className="flex flex-col items-center py-12 gap-3 text-center">
            <p className="text-lg font-semibold">Not enough ratings</p>
            <p className="text-sm text-muted-foreground">You need at least 2 rated items to play Pick 1!</p>
            <Button onClick={onClose}>Close</Button>
          </div>
        )}

        {step === "category" && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-lg font-semibold">Choose a category</p>
              <p className="text-sm text-muted-foreground mt-0.5">Pick from your rated items</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="default" className="rounded-full" onClick={() => handleCategorySelect("all")}>
                All ({allItems.length})
              </Button>
              {availableCategories.map((cat) => {
                const catColor = CATEGORIES.find((c) => c.name === cat)?.color ?? "";
                const count = allItems.filter((p) => p.item.category === cat).length;
                return (
                  <Button key={cat} variant="outline" className={`rounded-full ${catColor}`} onClick={() => handleCategorySelect(cat)}>
                    {cat} ({count})
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {step === "picking" && pair && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setStep("category")}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Change category
              </button>
              {selectedCat !== "all" && <Badge variant="outline">{selectedCat}</Badge>}
            </div>

            <p className="text-center text-base font-semibold">Which do you prefer?</p>

            <div className="grid grid-cols-2 gap-3">
              {pair.map((pick, idx) => (
                <button
                  key={`${pick.item.pageid}-${idx}`}
                  onClick={() => pickNext(pool)}
                  className="flex flex-col items-center gap-2 rounded-lg border-2 border-border p-3 hover:border-primary hover:bg-accent/50 transition-all"
                >
                  {pick.item.thumbnail ? (
                    <img src={pick.item.thumbnail} alt={pick.item.title} className="w-full h-32 object-cover rounded-md" />
                  ) : (
                    <div className="w-full h-32 rounded-md bg-muted flex items-center justify-center">
                      <span className="text-muted-foreground text-xs">No image</span>
                    </div>
                  )}
                  <p className="text-sm font-medium text-center line-clamp-2 w-full">{pick.item.title}</p>
                  <RatingStars rating={pick.rating.rating} readonly size="sm" />
                </button>
              ))}
            </div>

            <Button variant="ghost" size="sm" className="self-center gap-1.5 text-muted-foreground" onClick={() => pickNext(pool)}>
              <Shuffle className="h-3.5 w-3.5" />
              Skip pair
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Pick1Dialog;
