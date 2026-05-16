import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { TopRankings } from "@/components/TopRankings";
import { ReviewsList } from "@/components/ReviewsList";
import { DisplayForums } from "@/components/DisplayForums";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import Recommendations from "@/components/Recommendations";
import FollowingFeed from "@/components/FollowingFeed";
import TopLists from "@/components/TopLists";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import SEOHead from "@/components/SEOHead";

const Index = () => {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  const handleSearch = (query: string) => {
    navigate(`/search?query=${encodeURIComponent(query)}`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead url="/" />
      <Header onSearch={handleSearch} />

      <main className="container mx-auto px-6 py-8 flex-1">
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Column 1: Top Rankings + Recommendations */}
          <div className="space-y-8">
            <TopRankings limit={currentUser ? 5 : 10} />
            {currentUser && <Recommendations userId={currentUser.id} limit={5} />}
          </div>

          {/* Column 2: Top Forums + Following */}
          <div className="space-y-8">
            <DisplayForums limit={currentUser ? 5 : 10} />
            {currentUser && <FollowingFeed userId={currentUser.id} />}
          </div>

          {/* Column 3: Top Reviews + Top Lists */}
          <div className="space-y-8">
            <ReviewsList limit={currentUser ? 4 : 8} />
            {currentUser && <TopLists limit={5} />}
          </div>

        </div>
      </main>

      <Footer />
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </div>
  );
};

export default Index;
