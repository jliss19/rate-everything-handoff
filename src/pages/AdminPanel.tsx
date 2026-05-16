import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  getItemRequests,
  approveItemRequest,
  declineItemRequest,
  getAllUserCreatedItems,
  deleteItem,
  ItemRequest,
  ItemRequestStatus,
  DatabaseItem,
} from "@/lib/database";
import { isAdmin } from "@/lib/admin";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";
import {
  ShieldCheck,
  Clock,
  CheckCircle,
  XCircle,
  User,
  Package,
  Check,
  X,
  Trash2,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";

type PanelTab = 'requests' | 'items';

const REQUEST_TABS: { label: string; value: ItemRequestStatus | 'all' }[] = [
  { label: "Pending", value: "pending" },
  { label: "All", value: "all" },
  { label: "Approved", value: "approved" },
  { label: "Declined", value: "declined" },
];

const STATUS_CONFIG = {
  pending:  { label: "Pending",  icon: Clock,        className: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  approved: { label: "Approved", icon: CheckCircle,  className: "text-green-600 bg-green-50 border-green-200" },
  declined: { label: "Declined", icon: XCircle,      className: "text-red-600 bg-red-50 border-red-200" },
};

const AdminPanel = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [panelTab, setPanelTab] = useState<PanelTab>('requests');
  const [requests, setRequests] = useState<ItemRequest[]>([]);
  const [allItems, setAllItems] = useState<DatabaseItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [requestTab, setRequestTab] = useState<ItemRequestStatus | 'all'>("pending");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) { navigate("/"); return; }
    if (!isAdmin(currentUser.id)) { navigate("/"); return; }
    Promise.allSettled([getItemRequests(), getAllUserCreatedItems()])
      .then(([reqResult, itemsResult]) => {
        if (reqResult.status === 'fulfilled') setRequests(reqResult.value);
        else toast.error("Failed to load requests — check that Firebase rules are deployed");
        if (itemsResult.status === 'fulfilled') setAllItems(itemsResult.value);
        else toast.error("Failed to load items");
      })
      .finally(() => setIsLoading(false));
  }, [currentUser?.id, authLoading]);

  const filtered = useMemo(
    () => requestTab === "all" ? requests : requests.filter((r) => r.status === requestTab),
    [requests, requestTab]
  );

  const handleApprove = async (req: ItemRequest) => {
    if (!currentUser || !req.id) return;
    setActionLoading(req.id);
    try {
      await approveItemRequest(req.id, currentUser.id, req);
      setRequests((prev) => prev.map((r) => r.id === req.id ? { ...r, status: 'approved' } : r));
      toast.success(`"${req.title}" approved and item created`);
    } catch {
      toast.error("Failed to approve request");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDecline = async (req: ItemRequest) => {
    if (!currentUser || !req.id) return;
    setActionLoading(req.id + '-decline');
    try {
      await declineItemRequest(req.id, currentUser.id);
      setRequests((prev) => prev.map((r) => r.id === req.id ? { ...r, status: 'declined' } : r));
      toast.success(`"${req.title}" declined`);
    } catch {
      toast.error("Failed to decline request");
    } finally {
      setActionLoading(null);
    }
  };

  const handleItemDelete = async (item: DatabaseItem) => {
    if (!item.id) return;
    if (confirmDeleteId !== item.id) { setConfirmDeleteId(item.id); return; }
    setDeleting(true);
    try {
      await deleteItem(item.id);
      setAllItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success(`"${item.title}" deleted`);
    } catch {
      toast.error("Failed to delete item");
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  };

  const counts = useMemo(() => ({
    pending:  requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    declined: requests.filter((r) => r.status === 'declined').length,
    all:      requests.length,
  }), [requests]);

  if (authLoading) return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </main>
    </div>
  );
  if (!currentUser || !isAdmin(currentUser.id)) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

          {/* Page header */}
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Admin Panel</h1>
              <p className="text-sm text-muted-foreground">Manage item requests and created items</p>
            </div>
          </div>

          {/* Top-level panel tabs */}
          <div className="flex gap-2 border-b border-border pb-1">
            {(['requests', 'items'] as PanelTab[]).map((t) => (
              <button
                key={t}
                onClick={() => setPanelTab(t)}
                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  panelTab === t
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === 'requests' ? `Requests (${requests.length})` : `Manage Items (${allItems.length})`}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : panelTab === 'requests' ? (
            <>
              {/* Request status filter tabs */}
              <div className="flex gap-2 flex-wrap">
                {REQUEST_TABS.map(({ label, value }) => (
                  <button
                    key={value}
                    onClick={() => setRequestTab(value)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      requestTab === value
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border hover:bg-muted"
                    }`}
                  >
                    {label}
                    <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                      requestTab === value ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      {counts[value]}
                    </span>
                  </button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <Card>
                  <CardContent className="py-16 text-center text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="font-medium">No {requestTab === "all" ? "" : requestTab} requests</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filtered.map((req) => {
                    const cfg = STATUS_CONFIG[req.status];
                    const Icon = cfg.icon;
                    const approving = actionLoading === req.id;
                    const declining = actionLoading === req.id + '-decline';
                    return (
                      <Card key={req.id}>
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold">{req.title}</h3>
                                {req.category && <Badge variant="outline" className="text-xs">{req.category}</Badge>}
                                <span className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.className}`}>
                                  <Icon className="h-3 w-3" />{cfg.label}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{req.description}</p>
                              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1"><User className="h-3 w-3" />{req.userName}</span>
                                <span>{formatRelativeTime(req.createdAt)}</span>
                              </div>
                            </div>
                            {req.status === 'pending' && (
                              <div className="flex flex-col gap-2 shrink-0">
                                <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" disabled={approving || declining} onClick={() => handleApprove(req)}>
                                  <Check className="h-3.5 w-3.5" />{approving ? "Approving…" : "Approve"}
                                </Button>
                                <Button size="sm" variant="outline" className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50" disabled={approving || declining} onClick={() => handleDecline(req)}>
                                  <X className="h-3.5 w-3.5" />{declining ? "Declining…" : "Decline"}
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Manage Items tab */
            allItems.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No user-created items</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {allItems.map((item) => {
                  const pending = confirmDeleteId === item.id;
                  return (
                    <Card key={item.id}>
                      <CardContent className="p-4 flex items-center gap-4">
                        {item.thumbnail ? (
                          <img src={item.thumbnail} alt={item.title} className="w-12 h-12 object-cover rounded shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded bg-muted flex items-center justify-center shrink-0">
                            <Package className="h-5 w-5 text-muted-foreground opacity-40" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => !pending && navigate(`/item/USER${item.pageid}`)}>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{item.title}</span>
                            {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><User className="h-3 w-3" />{item.creatorName ?? "Unknown"}</span>
                            <span>{formatRelativeTime(item.createdAt)}</span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          {pending ? (
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-destructive" />
                              <span className="text-xs text-muted-foreground">Delete?</span>
                              <Button size="sm" variant="destructive" disabled={deleting} onClick={() => handleItemDelete(item)}>
                                {deleting ? "…" : "Yes"}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(null)}>No</Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive gap-1.5" onClick={() => handleItemDelete(item)}>
                              <Trash2 className="h-3.5 w-3.5" />Delete
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )
          )}

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminPanel;
