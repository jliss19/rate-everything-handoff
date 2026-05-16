import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowLeft, List } from "lucide-react";
import { getUserProfile, getPublicListsByUser, UserList, UserProfile } from "@/lib/database";
import { CATEGORIES } from "@/lib/wikimedia";
import { toast } from "sonner";

const PublicLists = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();

  const [lists, setLists] = useState<UserList[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) { navigate("/"); return; }
    Promise.all([
      getPublicListsByUser(userId),
      getUserProfile(userId),
    ])
      .then(([l, p]) => { setLists(l); setProfile(p); })
      .catch(() => toast.error("Failed to load lists"))
      .finally(() => setIsLoading(false));
  }, [userId]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Button variant="ghost" className="-ml-2 mb-4" onClick={() => navigate(`/user/${userId}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />Back to profile
          </Button>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <List className="h-5 w-5 text-primary" />
                <h1 className="text-xl font-semibold">
                  {profile ? `${profile.name}'s Lists` : "Lists"}
                  {!isLoading && <span className="ml-2 text-sm text-muted-foreground font-normal">({lists.length})</span>}
                </h1>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
              ) : lists.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <List className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>No public lists yet.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {lists.map((list) => {
                    const itemCount = Object.keys(list.items || {}).length;
                    const previews = Object.values(list.items || {}).slice(0, 3).map((i) => i.thumbnail).filter(Boolean) as string[];
                    const catColor = CATEGORIES.find((c) => c.name === list.category)?.color;
                    return (
                      <div
                        key={list.id}
                        className="flex items-center gap-3 border-b border-border pb-3 last:border-0 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                        onClick={() => navigate(`/list/${list.id}`)}
                      >
                        <div className="flex -space-x-2 shrink-0">
                          {previews.length > 0 ? previews.map((src, i) => (
                            <img key={i} src={src} className="w-8 h-8 object-cover rounded border-2 border-background" alt="" />
                          )) : (
                            <div className="w-8 h-8 rounded bg-muted flex items-center justify-center">
                              <List className="h-3.5 w-3.5 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm truncate">{list.title}</span>
                            {list.category && <Badge variant="outline" className={`text-xs shrink-0 ${catColor ?? ""}`}>{list.category}</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground">{itemCount} item{itemCount !== 1 ? "s" : ""}</p>
                          {list.description && <p className="text-xs text-muted-foreground line-clamp-1">{list.description}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PublicLists;
