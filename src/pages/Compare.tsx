import { useEffect, useState, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { GitCompareArrows, Search, Star, MessageSquare } from "lucide-react";
import { getItemStats, getItemByPageId, DatabaseItem, ItemStats } from "@/lib/database";
import { searchWikidata, getWikidataItem, CATEGORIES } from "@/lib/wikimedia";
import { RatingStars } from "@/components/RatingStars";
import { toast } from "sonner";

interface CompareItem extends DatabaseItem {
  stats: ItemStats;
}

const EMPTY_STATS: ItemStats = { averageRating: 0, totalRatings: 0, ratings: {} };

const loadItem = async (pageid: number): Promise<CompareItem | null> => {
  try {
    // Try DB first (has category, creator info etc.)
    const dbItem = await getItemByPageId(pageid);
    const stats = await getItemStats(pageid.toString());
    if (dbItem) return { ...dbItem, stats };

    // Fall back to Wikidata so pre-populated items always show
    const wikiItem = await getWikidataItem(pageid);
    if (!wikiItem) return null;
    return {
      id: String(pageid),
      pageid: wikiItem.pageid,
      title: wikiItem.title,
      description: wikiItem.description,
      extract: wikiItem.extract,
      thumbnail: wikiItem.thumbnail,
      createdAt: 0,
      updatedAt: 0,
      stats,
    };
  } catch {
    return null;
  }
};

// ─── Slot search with live dropdown ──────────────────────────────────────────

interface SlotSearchProps {
  onSelect: (pageid: number) => void;
}

const SlotSearch = ({ onSelect }: SlotSearchProps) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<{ pageid: number; title: string; description: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) { setSuggestions([]); setShowDropdown(false); return; }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const results = await searchWikidata(trimmed);
        setSuggestions(results.slice(0, 6).map((r) => ({ pageid: r.pageid, title: r.title, description: r.description })));
        setShowDropdown(true);
        setActiveIndex(-1);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const handleSelect = (pageid: number, title: string) => {
    setShowDropdown(false);
    setQuery(title);
    onSelect(pageid);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, -1)); }
    else if (e.key === "Enter" && activeIndex >= 0) { e.preventDefault(); handleSelect(suggestions[activeIndex].pageid, suggestions[activeIndex].title); }
    else if (e.key === "Escape") { setShowDropdown(false); setActiveIndex(-1); }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search for an item..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
            className="pl-10 bg-background border-border"
            autoComplete="off"
          />
        </div>
      </div>

      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-50 overflow-hidden">
          {isLoading ? (
            <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-muted-foreground">No results</div>
          ) : (
            suggestions.map((item, i) => (
              <button
                key={item.pageid}
                type="button"
                className={`w-full text-left px-4 py-2.5 flex flex-col gap-0.5 hover:bg-accent transition-colors ${i === activeIndex ? "bg-accent" : ""}`}
                onMouseDown={(e) => { e.preventDefault(); handleSelect(item.pageid, item.title); }}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <span className="text-sm font-medium text-card-foreground truncate">{item.title}</span>
                {item.description && (
                  <span className="text-xs text-muted-foreground truncate">{item.description}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

// ─── Slot display ─────────────────────────────────────────────────────────────

const CompareSlot = ({
  item,
  onClear,
  onSelect,
}: {
  item: CompareItem | null;
  onClear: () => void;
  onSelect: (pageid: number) => void;
}) => {
  if (!item) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-5">
          <p className="text-sm font-medium mb-3 text-muted-foreground">Search for an item</p>
          <SlotSearch onSelect={onSelect} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex gap-4 mb-4">
          {item.thumbnail && (
            <img src={item.thumbnail} alt={item.title} className="w-20 h-20 object-cover rounded shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <Link to={`/item/${item.pageid}`} className="font-bold text-lg hover:underline block truncate">
              {item.title}
            </Link>
            {item.category && <Badge variant="outline" className="mt-1">{item.category}</Badge>}
            <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{item.description}</p>
          </div>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Average rating</span>
            <div className="flex items-center gap-2">
              <RatingStars rating={item.stats.averageRating} readonly size="sm" />
              <span className="text-sm font-medium">{item.stats.averageRating.toFixed(1)}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total ratings</span>
            <div className="flex items-center gap-1 text-sm font-medium">
              <Star className="h-3.5 w-3.5" />
              {item.stats.totalRatings}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Reviews</span>
            <div className="flex items-center gap-1 text-sm font-medium">
              <MessageSquare className="h-3.5 w-3.5" />
              {Object.values(item.stats.ratings || {}).filter((r) => r.review?.trim()).length}
            </div>
          </div>
          <div className="pt-1">
            <p className="text-xs text-muted-foreground mb-2">Rating distribution</p>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Object.values(item.stats.ratings || {}).filter((r) => r.rating === star).length;
              const pct = item.stats.totalRatings > 0 ? (count / item.stats.totalRatings) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-2 mb-1">
                  <span className="text-xs w-4 text-right">{star}</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs w-4">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <Button variant="outline" size="sm" className="mt-4 w-full" onClick={onClear}>
          Change item
        </Button>
      </CardContent>
    </Card>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const Compare = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [leftItem, setLeftItem] = useState<CompareItem | null>(null);
  const [rightItem, setRightItem] = useState<CompareItem | null>(null);
  const [leftLoading, setLeftLoading] = useState(false);
  const [rightLoading, setRightLoading] = useState(false);

  const leftId = searchParams.get("a");
  const rightId = searchParams.get("b");

  useEffect(() => {
    if (!leftId) { setLeftItem(null); return; }
    setLeftLoading(true);
    loadItem(parseInt(leftId)).then(setLeftItem).finally(() => setLeftLoading(false));
  }, [leftId]);

  useEffect(() => {
    if (!rightId) { setRightItem(null); return; }
    setRightLoading(true);
    loadItem(parseInt(rightId)).then(setRightItem).finally(() => setRightLoading(false));
  }, [rightId]);

  const selectLeft = (pageid: number) =>
    setSearchParams((p) => { p.set("a", String(pageid)); return p; });
  const selectRight = (pageid: number) =>
    setSearchParams((p) => { p.set("b", String(pageid)); return p; });
  const clearLeft = () =>
    setSearchParams((p) => { p.delete("a"); return p; });
  const clearRight = () =>
    setSearchParams((p) => { p.delete("b"); return p; });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="flex items-center gap-2 mb-6">
            <GitCompareArrows className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Compare</h1>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">Item A</h2>
              {leftLoading ? (
                <Card><CardContent className="p-5 flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></CardContent></Card>
              ) : (
                <CompareSlot item={leftItem} onClear={clearLeft} onSelect={selectLeft} />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">Item B</h2>
              {rightLoading ? (
                <Card><CardContent className="p-5 flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></CardContent></Card>
              ) : (
                <CompareSlot item={rightItem} onClear={clearRight} onSelect={selectRight} />
              )}
            </div>
          </div>

          {leftItem && rightItem && (
            <Card className="mt-6">
              <CardHeader>
                <h2 className="text-lg font-semibold">Head-to-head</h2>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border">
                      <th className="text-left py-2 font-normal w-1/3">Metric</th>
                      <th className="text-center py-2 font-medium text-foreground w-1/3 truncate max-w-[150px]">{leftItem.title}</th>
                      <th className="text-center py-2 font-medium text-foreground w-1/3 truncate max-w-[150px]">{rightItem.title}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        label: "Avg rating",
                        left: leftItem.stats.averageRating.toFixed(2),
                        right: rightItem.stats.averageRating.toFixed(2),
                        better: leftItem.stats.averageRating > rightItem.stats.averageRating ? "left" : leftItem.stats.averageRating < rightItem.stats.averageRating ? "right" : "tie",
                      },
                      {
                        label: "Total ratings",
                        left: leftItem.stats.totalRatings,
                        right: rightItem.stats.totalRatings,
                        better: leftItem.stats.totalRatings > rightItem.stats.totalRatings ? "left" : leftItem.stats.totalRatings < rightItem.stats.totalRatings ? "right" : "tie",
                      },
                      {
                        label: "Reviews",
                        left: Object.values(leftItem.stats.ratings || {}).filter((r) => r.review?.trim()).length,
                        right: Object.values(rightItem.stats.ratings || {}).filter((r) => r.review?.trim()).length,
                        better: null,
                      },
                    ].map((row) => (
                      <tr key={row.label} className="border-b border-border last:border-0">
                        <td className="py-2 text-muted-foreground">{row.label}</td>
                        <td className={`py-2 text-center font-medium ${row.better === "left" ? "text-green-400" : ""}`}>{row.left}</td>
                        <td className={`py-2 text-center font-medium ${row.better === "right" ? "text-green-400" : ""}`}>{row.right}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Compare;
