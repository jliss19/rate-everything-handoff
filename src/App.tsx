import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import Index from "./pages/Index";
import Forum from "./pages/Forum";
import ProfileRouter from "./pages/ProfileRouter";
import ItemPage from "./pages/ItemPage";
import NotFound from "./pages/NotFound";
import TopRankedPage from "./pages/TopRankedPage";
import ReviewsPage from "./pages/ReviewsPage";
import FollowingPage from "./pages/FollowingPage";
import Post from "./pages/Post";
import SearchResultsPage from "./pages/SearchResultsPage";
import CreateItem from "./pages/CreateItem";
import Watchlist from "./pages/Watchlist";
import MyLists from "./pages/MyLists";
import ListDetail from "./pages/ListDetail";
import Compare from "./pages/Compare";
import ProfileRatings from "./pages/ProfileRatings";
import ProfilePosts from "./pages/ProfilePosts";
import ProfileComments from "./pages/ProfileComments";
import ProfileItems from "./pages/ProfileItems";
import PublicLists from "./pages/PublicLists";
import Settings from "./pages/Settings";
import AdminPanel from "./pages/AdminPanel";

const queryClient = new QueryClient();

const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') || '/';

// Redirects /profile → /user/:currentUserId
const ProfileRedirect = () => {
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;
  if (!currentUser) return <Navigate to="/" replace />;
  return <Navigate to={`/user/${currentUser.id}`} replace />;
};

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter basename={basePath} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/forum" element={<Forum />} />
            <Route path="/profile" element={<ProfileRedirect />} />
            <Route path="/user/:userId" element={<ProfileRouter />} />
            <Route path="/user/:userId/ratings" element={<ProfileRatings />} />
            <Route path="/user/:userId/posts" element={<ProfilePosts />} />
            <Route path="/user/:userId/comments" element={<ProfileComments />} />
            <Route path="/user/:userId/items" element={<ProfileItems />} />
            <Route path="/user/:userId/lists" element={<PublicLists />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/item/:pageid" element={<ItemPage />} />
            <Route path="/top-ranked" element={<TopRankedPage />} />
            <Route path="/toprated" element={<Navigate to="/top-ranked" replace />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/following" element={<FollowingPage />} />
            <Route path="/post/:id" element={<Post />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/CreateItem" element={<CreateItem />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/my-lists" element={<MyLists />} />
            <Route path="/list/:listId" element={<ListDetail />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/admin" element={<AdminPanel />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
