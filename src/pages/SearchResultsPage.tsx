import SEOHead from "@/components/SEOHead";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import { SearchResults, WikiItem } from "@/components/SearchResults";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import { searchWikidata, CATEGORY_MAP } from "@/lib/wikimedia";
import { getAllUserItems, DatabaseItem } from "@/lib/database";

const PAGE_SIZE = 18;

const SearchResultsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const resultsRef = useRef<HTMLDivElement>(null);

  const query    = searchParams.get("query") || "";
  const category = searchParams.get("category") || "";
  const page     = parseInt(searchParams.get("page") || "0", 10);
  const offset   = page * PAGE_SIZE;

  const effectiveQid   = category ? CATEGORY_MAP[category] : "";
  const effectiveLabel = category;

  const [results, setResults]                 = useState<WikiItem[]>([]);
  const [dbResults, setDbResults]             = useState<WikiItem[]>([]);
  const [wikidataHasMore, setWikidataHasMore] = useState(false);
  const [userHasMore, setUserHasMore]         = useState(false);
  const [activeTab, setActiveTab]             = useState<"wikidata" | "user">("wikidata");
  const [isLoading, setIsLoading]             = useState(false);
  const [authModalOpen, setAuthModalOpen]     = useState(false);

  useEffect(() => {
    const runSearch = async () => {
      if (!query && !effectiveQid) return;
      setIsLoading(true);
      if (page === 0) setActiveTab("wikidata");

      try {
        const r = await searchWikidata(query, effectiveQid || undefined, offset);
        setResults(r);
        setWikidataHasMore(r.length === PAGE_SIZE);
      } catch (e) {
        console.error("Search error:", e);
        setResults([]);
        setWikidataHasMore(false);
      }

      try {
        const all = await getAllUserItems();
        const filtered = all
          .filter((item: DatabaseItem) => {
            const matchesText = !query || item.title.toLowerCase().includes(query.toLowerCase());
            const matchesCategory = !category || item.category === category;
            return matchesText && matchesCategory;
          })
          .map((item: DatabaseItem): WikiItem => ({
            pageid: item.pageid,
            title: item.title,
            description: item.description,
            extract: item.extract,
            thumbnail: item.thumbnail,
          }));
        setDbResults(filtered.slice(offset, offset + PAGE_SIZE));
        setUserHasMore(filtered.length > offset + PAGE_SIZE);
      } catch (e) {
        console.error("Database search error:", e);
        setDbResults([]);
        setUserHasMore(false);
      } finally {
        setIsLoading(false);
        if (page > 0) {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    };
    runSearch();
  }, [query, effectiveQid, offset]);

  const handleItemSelect = (item: WikiItem, isUserItem = false) => {
    navigate(isUserItem ? `/item/USER${item.pageid}` : `/item/${item.pageid}`);
  };

  const heading = effectiveLabel && query
    ? `"${query}" in ${effectiveLabel}`
    : effectiveLabel
    ? `Browsing: ${effectiveLabel}`
    : `Results for "${query}"`;

  const activeHasMore = activeTab === "wikidata" ? wikidataHasMore : userHasMore;

  const seoTitle = query && effectiveLabel
    ? `"${query}" in ${effectiveLabel}`
    : effectiveLabel
    ? `Browse ${effectiveLabel}`
    : query
    ? `Search: ${query}`
    : "Search";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={seoTitle}
        description={`Search results for ${query || effectiveLabel} on RateEverything. Find and rate movies, music, books, games, and more.`}
        url={`/search?query=${encodeURIComponent(query)}`}
      />
      <Header onSearch={(q) => navigate(`/search?query=${encodeURIComponent(q)}`)} />
      <main className="container mx-auto px-6 py-8 flex-1">

        {(query || effectiveLabel) && (
          <h1 className="text-2xl font-bold mb-4 text-foreground">{heading}</h1>
        )}


        {/* Source tabs */}
        <div className="flex gap-1 mb-6 border-b border-border">
          <button
            onClick={() => setActiveTab("wikidata")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "wikidata"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Wikidata
            {results.length > 0 && (
              <span className="ml-2 text-xs bg-muted rounded-full px-2 py-0.5">{results.length}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("user")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "user"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            User created
            {dbResults.length > 0 && (
              <span className="ml-2 text-xs bg-muted rounded-full px-2 py-0.5">{dbResults.length}</span>
            )}
          </button>
        </div>

        {/* Results */}
        <div ref={resultsRef}>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              <span className="ml-3 text-muted-foreground">Searching…</span>
            </div>
          ) : activeTab === "wikidata" ? (
            <SearchResults results={results} onItemSelect={(item) => handleItemSelect(item, false)} />
          ) : (
            <SearchResults results={dbResults} onItemSelect={(item) => handleItemSelect(item, true)} />
          )}
        </div>

        {/* Pagination — only shown when active tab has results and pagination is relevant */}
        {!isLoading && (page > 0 || activeHasMore) && (
          (activeTab === "wikidata" ? results.length > 0 : dbResults.length > 0) && (
            <div className="flex items-center justify-center gap-4 mt-8">
              {page > 0 && (
                <button
                  onClick={() => {
                    const params = new URLSearchParams(searchParams);
                    params.set("page", String(page - 1));
                    navigate(`/search?${params.toString()}`);
                  }}
                  className="px-5 py-2 rounded-md border border-border text-sm font-medium hover:bg-accent transition-colors"
                >
                  ← Previous
                </button>
              )}
              <span className="text-sm text-muted-foreground">Page {page + 1}</span>
              {activeHasMore && (
                <button
                  onClick={() => {
                    const params = new URLSearchParams(searchParams);
                    params.set("page", String(page + 1));
                    navigate(`/search?${params.toString()}`);
                  }}
                  className="px-5 py-2 rounded-md border border-border text-sm font-medium hover:bg-accent transition-colors"
                >
                  Load more →
                </button>
              )}
            </div>
          )
        )}
      </main>
      <Footer />
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </div>
  );
};

export default SearchResultsPage;
