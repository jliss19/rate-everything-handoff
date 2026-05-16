import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchBar } from "@/components/SearchBar";
import { AuthModal } from "@/components/AuthModal";
import Pick1Dialog from "@/components/Pick1Dialog";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { isAdmin } from "@/lib/admin";
import { getRandomWikidataItemId } from "@/lib/wikimedia";
import { Menu, User, LogOut, Bookmark, List, GitCompareArrows, LayoutList, Shuffle, Settings, ShieldCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface HeaderProps {
  onSearch?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onSearch }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pick1Open, setPick1Open] = useState(false);

  const currentUser = user ? convertFirebaseUser(user) : null;

  const handleSearch = (query: string) => {
    if (onSearch) {
      onSearch(query);
    } else {
      // default behavior: navigate to home (pages can react to query params if desired)
      navigate("/");
    }
  };

  const handleRandom = async () => {
    try {
      const pageId = await getRandomWikidataItemId();
      if (pageId) navigate(`/item/${pageId}`);
    } catch {}
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <>
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent whitespace-nowrap hover:opacity-80 transition-opacity">
              RateEverything
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="bg-card border-border">
                  <Menu className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-card border-border z-50 w-56">
                <DropdownMenuItem
                  className="cursor-pointer hover:bg-accent"
                  onClick={() => navigate('/compare')}
                >
                  <GitCompareArrows className="mr-2 h-4 w-4" />
                  Compare
                </DropdownMenuItem>
                {currentUser && (
                  <DropdownMenuItem
                    className="cursor-pointer hover:bg-accent"
                    onClick={() => setPick1Open(true)}
                  >
                    <Shuffle className="mr-2 h-4 w-4" />
                    Pick 1!
                  </DropdownMenuItem>
                )}
                {currentUser && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-accent"
                      onClick={() => navigate('/CreateItem')}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Create Item
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex-1">
              <SearchBar onSearch={handleSearch} />
            </div>

            <button
              type="button"
              onClick={handleRandom}
              title="Random item"
              aria-label="Random item"
              className="flex items-center justify-center h-10 w-10 shrink-0 rounded-md bg-amber-400 text-foreground hover:bg-amber-500 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <rect x="3.5" y="3.5" width="17" height="17" rx="3" className="stroke-current" />
                <circle cx="9" cy="9" r="1.4" className="fill-current" />
                <circle cx="15" cy="15" r="1.4" className="fill-current" />
                <circle cx="15" cy="9" r="1.4" className="fill-current" />
                <circle cx="9" cy="15" r="1.4" className="fill-current" />
              </svg>
            </button>

            <Link to="/forum">
              <Button variant="outline" className="whitespace-nowrap">
                Forum
              </Button>
            </Link>

            {currentUser && (
              <Link to="/my-lists">
                <Button variant="outline" className="whitespace-nowrap">
                  <LayoutList className="mr-2 h-4 w-4" />
                  My Lists
                </Button>
              </Link>
            )}


            {currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={currentUser.photoURL} />
                      <AvatarFallback className="text-xs">
                        {currentUser.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline">{currentUser.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-card border-border z-50 w-56">
                  <Link to={`/user/${currentUser.id}`}>
                    <DropdownMenuItem className="cursor-pointer hover:bg-accent">
                      <User className="mr-2 h-4 w-4" />
                      Profile
                    </DropdownMenuItem>
                  </Link>
                  <Link to="/my-lists">
                    <DropdownMenuItem className="cursor-pointer hover:bg-accent">
                      <Bookmark className="mr-2 h-4 w-4" />
                      My Lists
                    </DropdownMenuItem>
                  </Link>
                  <Link to="/settings">
                    <DropdownMenuItem className="cursor-pointer hover:bg-accent">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                  </Link>
                  {isAdmin(currentUser.id) && (
                    <>
                      <DropdownMenuSeparator />
                      <Link to="/admin">
                        <DropdownMenuItem className="cursor-pointer hover:bg-accent text-primary">
                          <ShieldCheck className="mr-2 h-4 w-4" />
                          Admin Panel
                        </DropdownMenuItem>
                      </Link>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer hover:bg-accent text-red-600"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                className="whitespace-nowrap"
                onClick={() => setAuthModalOpen(true)}
              >
                <User className="mr-2 h-4 w-4" />
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <Pick1Dialog open={pick1Open} onClose={() => setPick1Open(false)} />
    </>
  );
};

export default Header;
