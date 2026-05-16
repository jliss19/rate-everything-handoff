import { useState, useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNavigate, useSearchParams } from "react-router-dom";
import { searchWikidata, CATEGORIES } from "@/lib/wikimedia";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WikiItem } from "@/components/SearchResults";

interface SearchBarProps {
  onSearch?: (query: string) => void;
}

export const SearchBar = ({ onSearch }: SearchBarProps) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("query") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "All");
  const [suggestions, setSuggestions] = useState<WikiItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isUserInputRef = useRef(false);

  useEffect(() => {
    isUserInputRef.current = false;
    setShowDropdown(false);
    setSuggestions([]);
    setQuery(searchParams.get("query") || "");
    setCategory(searchParams.get("category") || "All");
  }, [searchParams]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Debounced live search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const categoryQid = category !== "All"
          ? CATEGORIES.find((c) => c.name === category)?.qid
          : undefined;
        const results = await searchWikidata(trimmed, categoryQid, 0);
        if (!isUserInputRef.current) return;
        setSuggestions(results.slice(0, 6));
        setShowDropdown(true);
        setActiveIndex(-1);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, category]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    isUserInputRef.current = false;
    setShowDropdown(false);
    setSuggestions([]);
    const params = new URLSearchParams();
    params.set("query", query.trim());
    if (category !== "All") params.set("category", category);
    navigate(`/search?${params.toString()}`);
  };

  const handleSelect = (item: WikiItem) => {
    setShowDropdown(false);
    setQuery(item.title);
    navigate(`/item/${item.pageid}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-3xl gap-2">
      {/* Merged search pill */}
      <div
        ref={wrapperRef}
        className="relative flex flex-1 items-center rounded-md border border-border bg-card focus-within:ring-1 focus-within:ring-ring overflow-visible"
      >
        {/* Category selector — borderless, flush left */}
        <Select
          value={category}
          onValueChange={(newCategory) => {
            setCategory(newCategory);
            if (query.trim()) {
              const params = new URLSearchParams();
              params.set("query", query.trim());
              if (newCategory !== "All") params.set("category", newCategory);
              navigate(`/search?${params.toString()}`);
            }
          }}
        >
          <SelectTrigger className="h-10 w-[110px] shrink-0 border-0 shadow-none rounded-none rounded-l-md bg-transparent focus:ring-0 focus:ring-offset-0 text-sm px-3">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-50">
            <SelectItem value="All">All</SelectItem>
            {CATEGORIES.map(({ name }) => (
              <SelectItem key={name} value={name}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Separator */}
        <div className="w-px h-5 bg-border shrink-0" />

        {/* Text input — borderless, no left/right padding conflict */}
        <Input
          type="text"
          placeholder="Search for anything to rate..."
          value={query}
          onChange={(e) => { isUserInputRef.current = true; setQuery(e.target.value); }}
          onKeyDown={handleKeyDown}
          className="flex-1 h-10 border-0 shadow-none rounded-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 pl-3 pr-10"
          autoComplete="off"
        />

        {/* Clickable search icon — right side */}
        <button
          type="submit"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          tabIndex={-1}
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Dropdown */}
        {showDropdown && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-50 overflow-hidden">
            {isLoading ? (
              <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
            ) : suggestions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-muted-foreground">No results</div>
            ) : (
              <>
                {suggestions.map((item, i) => (
                  <button
                    key={item.pageid}
                    type="button"
                    className={`w-full text-left px-4 py-2.5 flex flex-col gap-0.5 hover:bg-accent transition-colors ${i === activeIndex ? "bg-accent" : ""}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelect(item); }}
                    onMouseEnter={() => setActiveIndex(i)}
                  >
                    <span className="text-sm font-medium text-card-foreground truncate">{item.title}</span>
                    {item.description && (
                      <span className="text-xs text-muted-foreground truncate">{item.description}</span>
                    )}
                  </button>
                ))}
                <button
                  type="submit"
                  className="w-full text-left px-4 py-2 text-xs text-primary hover:bg-accent border-t border-border transition-colors"
                  onMouseDown={(e) => { e.preventDefault(); handleSubmit(e as any); }}
                >
                  See all results for "{query}" →
                </button>
              </>
            )}
          </div>
        )}
      </div>

    </form>
  );
};
