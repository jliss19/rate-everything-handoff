import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ItemDetail } from "@/components/ItemDetail";
import { WikiItem } from "@/components/SearchResults";
import { getWikidataItem } from "@/lib/wikimedia";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import Header from "@/components/Header";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { Link } from "react-router-dom";
import { TrendingUp, Star, Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DatabaseItem, getItemByPageId, getItemStats, ItemStats } from "@/lib/database";
import SEOHead from "@/components/SEOHead";

const ItemPage = () => {
  const { pageid } = useParams<{ pageid: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<WikiItem | null>(null);
  const [itemStats, setItemStats] = useState<ItemStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const { user, logout } = useAuth();

  const currentUser = user ? convertFirebaseUser(user) : null;

  useEffect(() => {
    console.log("ItemID: ", pageid);
    const loadItem = async () => {
      if (!pageid) {
        navigate("/");
        return;
      }

      setIsLoading(true);
      if (pageid.startsWith("USER")) {
        const userPageId = parseInt(pageid.replace("USER", ""), 10);
        try {
          const itemData = await getItemByPageId(userPageId);
          if (!itemData) {
          navigate("/");
          return;
          }
          setItem(itemData);
        getItemStats(userPageId.toString()).then(setItemStats).catch(() => {});
        } catch (error) {
          console.error("Error loading user item:", error);
          navigate("/");
        } finally {
          setIsLoading(false);
        }
      } else {
      try {
        const pageIdNum = parseInt(pageid, 10);
        if (isNaN(pageIdNum)) {
          navigate("/");
          return;
        }

        const itemData = await getWikidataItem(pageIdNum);
        if (!itemData) {
          navigate("/");
          return;
        }
        setItem(itemData);
        getItemStats(pageid).then(setItemStats).catch(() => {});
      } catch (error) {
        console.error("Error loading item:", error);
        navigate("/");
      } finally {
        setIsLoading(false);
      }
    }
    };

    loadItem();
    console.log("Item: ", item);
  }, [pageid, navigate]);

  const handleBack = () => {
    navigate("/");
  };

  const handleSearch = async (query: string) => {
    setSearchLoading(true);
    try {
      // Navigate to home page with search - this could be enhanced later
      navigate("/");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading item...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!item) {
    return null;
  }

  const itemJsonLd: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: item.title,
      description: item.description || item.extract,
      url: `https://rateeverything-8a8f0.web.app/item/${pageid}`,
      image: item.thumbnail,
    },
    ...(itemStats && itemStats.totalRatings > 0
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: item.title,
            description: item.description || item.extract,
            image: item.thumbnail,
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: itemStats.averageRating.toFixed(1),
              ratingCount: itemStats.totalRatings,
              bestRating: 5,
              worstRating: 1,
            },
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={item.title}
        description={item.description || item.extract || `Rate and review ${item.title} on RateEverything.`}
        image={item.thumbnail}
        url={`/item/${pageid}`}
        jsonLd={itemJsonLd}
      />
      <Header onSearch={handleSearch} />

      {/* Main Content */}
      <main className="flex-1 p-6">
        <ItemDetail item={item} onBack={handleBack} />
      </main>
      
      <Footer />
      
      <AuthModal 
        open={authModalOpen} 
        onOpenChange={setAuthModalOpen} 
      />
    </div>
  );
};

export default ItemPage;

