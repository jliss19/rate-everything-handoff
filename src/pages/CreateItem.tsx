import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  createOrUpdateItem,
  getUserItems,
  submitItemRequest,
  getUserItemRequests,
  DatabaseItem,
  ItemRequest,
} from "@/lib/database";
import { isAdmin } from "@/lib/admin";
import { CATEGORIES } from "@/lib/wikimedia";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";
import {
  Package,
  Plus,
  X,
  Search,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Send,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_CONFIG = {
  pending:  { label: "Pending",  icon: Clock,        className: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  approved: { label: "Approved", icon: CheckCircle,  className: "text-green-600 bg-green-50 border-green-200" },
  declined: { label: "Declined", icon: XCircle,      className: "text-red-600 bg-red-50 border-red-200" },
};

const CreateItem = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);
  const admin = useMemo(() => !!currentUser && isAdmin(currentUser.id), [currentUser]);

  // Admin: own items list
  const [userItems, setUserItems] = useState<DatabaseItem[]>([]);
  // User: request history
  const [requests, setRequests] = useState<ItemRequest[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");


  useEffect(() => {
    if (!currentUser?.id) { setIsLoading(false); return; }
    if (admin) {
      getUserItems(currentUser.id)
        .then(setUserItems)
        .catch(() => toast.error("Failed to load items"))
        .finally(() => setIsLoading(false));
    } else {
      getUserItemRequests(currentUser.id)
        .then(setRequests)
        .catch(() => toast.error("Failed to load requests"))
        .finally(() => setIsLoading(false));
    }
  }, [currentUser?.id, admin]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return userItems;
    const q = search.toLowerCase();
    return userItems.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description?.toLowerCase().includes(q) ||
        i.category?.toLowerCase().includes(q)
    );
  }, [userItems, search]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setCategory("");
    setShowForm(false);
  };

  const handleAdminCreate = async () => {
    if (!name.trim() || !description.trim()) { toast.error("Name and description are required"); return; }
    if (!currentUser) return;
    setSubmitting(true);
    try {
      await createOrUpdateItem(
        {
          pageid: Date.now(),
          title: name.trim(),
          description: description.trim().slice(0, 150),
          extract: description.trim(),
          category: category || undefined,
        },
        { name: currentUser.isAnonymous ? "Anonymous" : currentUser.name, id: currentUser.id }
      );
      toast.success("Item created");
      resetForm();
      const items = await getUserItems(currentUser.id);
      setUserItems(items);
    } catch {
      toast.error("Failed to create item");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUserRequest = async () => {
    if (!name.trim() || !description.trim()) { toast.error("Name and description are required"); return; }
    if (!currentUser) return;
    setSubmitting(true);
    try {
      await submitItemRequest({
        userId: currentUser.id,
        userName: currentUser.isAnonymous ? "Anonymous" : currentUser.name,
        title: name.trim(),
        description: description.trim(),
        category: category || undefined,
      });
      toast.success("Request submitted — an admin will review it shortly");
      resetForm();
      const reqs = await getUserItemRequests(currentUser.id);
      setRequests(reqs);
    } catch {
      toast.error("Failed to submit request");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRequest = async (item: DatabaseItem) => {
    if (!tempTitle.trim() || !tempDescription.trim() || !CurrReason.trim()) {
      setIsCreateDialogEditID(null);
      return;
    } else {
      setIsCreateDialogEditID(null);
      let u: string;
      if (currentUser.isAnonymous) { u = "Anonymous" } else { u = currentUser.name }
      try {
        const newRequestId = await createOrUpdateItemEditRequest(
          {
            pageid: item.pageid,
            title: item.title,
            newTitle: tempTitle,
            description: item.description,
            newDescription: tempDescription,
            reason: CurrReason,
            userName: currentUser.name,
            userid: currentUser.id,
          });
      } catch (error) {
        console.error("Error updating item:", error);
      }
    }
  };

  const handleEditItem = (item: DatabaseItem) => { }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

          {/* Page header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{admin ? "My Items" : "Request an Item"}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {admin
                  ? "Items you've created for the community to rate"
                  : "Submit a request to have an item added to the site"}
              </p>
            </div>
            {currentUser && !showForm && (
              <Button onClick={() => setShowForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                {admin ? "New Item" : "New Request"}
              </Button>
            )}
          </div>

          {/* Form */}
          {showForm && currentUser && (
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-lg font-semibold">
                    {admin ? "Create New Item" : "Submit Item Request"}
                  </h2>
                  <Button variant="ghost" size="icon" onClick={resetForm}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <Input
                  placeholder="Item name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Textarea
                  placeholder="Describe this item — what it is, why people might want to rate it…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Category <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a category…" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(({ name: n }) => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-3 pt-1">
                  <Button
                    onClick={admin ? handleAdminCreate : handleUserRequest}
                    disabled={submitting}
                    className="flex-1 gap-2"
                  >
                    {admin ? (
                      submitting ? "Creating…" : "Create Item"
                    ) : (
                      <><Send className="h-4 w-4" />{submitting ? "Submitting…" : "Submit Request"}</>
                    )}
                  </Button>
                  <Button variant="outline" onClick={resetForm}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Not signed in */}
          {!currentUser && (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p className="font-medium">Sign in to request items</p>
              </CardContent>
            </Card>
          )}

          {/* Admin: items list */}
          {admin && currentUser && (
            <div className="space-y-4">
              {userItems.length > 8 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    className="pl-9"
                    placeholder="Search your items…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              )}
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : filteredItems.length === 0 ? (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    {userItems.length === 0
                      ? <><p className="font-medium">No items yet</p><p className="text-sm mt-1">Create your first item using the button above</p></>
                      : <p className="font-medium">No items match your search</p>
                    }
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredItems.map((item) => (
                    <Card key={item.id} className="flex flex-col overflow-hidden hover:border-primary/40 transition-colors cursor-pointer"
                      onClick={() => navigate(`/item/USER${item.pageid}`)}>
                      <div className="flex gap-3 p-4 flex-1">
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt={item.title} className="w-14 h-14 object-cover rounded shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded bg-muted flex items-center justify-center shrink-0">
                            <Package className="h-6 w-6 text-muted-foreground opacity-40" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm leading-snug line-clamp-2">{item.title}</h3>
                          {item.category && <Badge variant="outline" className="text-xs mt-1">{item.category}</Badge>}
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                          <p className="text-xs text-muted-foreground mt-1.5">Created {formatRelativeTime(item.createdAt)}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Regular user: request history */}
          {!admin && currentUser && (
            <div className="space-y-3">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : requests.length === 0 ? (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    <Send className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="font-medium">No requests yet</p>
                    <p className="text-sm mt-1">Submit a request and an admin will review it</p>
                  </CardContent>
                </Card>
              ) : (
                requests.map((req) => {
                  const cfg = STATUS_CONFIG[req.status];
                  const Icon = cfg.icon;
                  return (
                    <Card key={req.id}>
                      <CardContent className="p-4 flex items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm">{req.title}</h3>
                            {req.category && <Badge variant="outline" className="text-xs">{req.category}</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{req.description}</p>
                          <p className="text-xs text-muted-foreground mt-1.5">Submitted {formatRelativeTime(req.createdAt)}</p>
                        </div>
                        <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border shrink-0 ${cfg.className}`}>
                          <Icon className="h-3.5 w-3.5" />
                          {cfg.label}
                        </span>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CreateItem;
