import SEOHead from "@/components/SEOHead";
import { useEffect, useState } from "react";
import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { ThumbsUp, ThumbsDown, MessageCircle, ArrowLeft, Send, Trash2, Clock, CornerDownRight } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getPostById,
  getPostReplies,
  createOrUpdateForumPost,
  deleteForumNode,
  likeForumPost,
  dislikeForumPost,
  likeForumNode,
  dislikeForumNode,
  ForumPost,
} from "@/lib/database";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

// ─── Recursive reply thread ───────────────────────────────────────────────────

interface ReplyThreadProps {
  reply: ForumPost;
  /** Firebase path to this reply node, e.g. "forums/postId/replies/replyId" */
  nodePath: string;
  /** Value passed as parentid when replying to this reply */
  replyParentId: string;
  currentUserId?: string;
  currentUserName?: string;
  isAnonymous?: boolean;
  postTitle: string;
  activeReplyId: string | null;
  onSetActive: (id: string | null) => void;
  onRefresh: () => void;
  onDeleteRequest: (path: string, label: string) => void;
  depth?: number;
}

const ReplyThread = ({
  reply,
  nodePath,
  replyParentId,
  currentUserId,
  currentUserName,
  isAnonymous,
  postTitle,
  activeReplyId,
  onSetActive,
  onRefresh,
  onDeleteRequest,
  depth = 0,
}: ReplyThreadProps) => {
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [likes, setLikes] = useState(reply.likes || 0);
  const [dislikes, setDislikes] = useState(reply.dislikes || 0);

  const isActive = activeReplyId === reply.id;
  const nestedReplies = Object.entries(reply.replies || {}).map(([id, r]) => ({ ...r, id }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const handleSubmit = async () => {
    if (!replyText.trim() || !currentUserId) return;
    setSubmitting(true);
    try {
      const name = isAnonymous ? "Anonymous" : (currentUserName ?? "Anonymous");
      await createOrUpdateForumPost(
        { title: postTitle, post: replyText.trim(), parentid: replyParentId, isReply: true },
        { name, id: currentUserId }
      );
      setReplyText("");
      onSetActive(null);
      onRefresh();
      toast.success("Reply posted!");
    } catch {
      toast.error("Failed to post reply");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={depth > 0 ? "pl-4 border-l-2 border-border" : ""}>
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap mb-3">
            {reply.post}
          </p>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Avatar className="h-5 w-5">
                <AvatarFallback className="text-[10px]">
                  {reply.userName?.charAt(0).toUpperCase() ?? "?"}
                </AvatarFallback>
              </Avatar>
              <Link to={`/user/${reply.userid}`} className="font-medium text-foreground hover:underline">
                {reply.userName}
              </Link>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(reply.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                onClick={async () => {
                  if (!currentUserId) { toast.error("Sign in to react"); return; }
                  try {
                    const res = await likeForumNode(nodePath, currentUserId);
                    setLikes(res.likes);
                    setDislikes(res.dislikes);
                  } catch {}
                }}
              >
                <ThumbsUp className="h-3 w-3" />{likes}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                onClick={async () => {
                  if (!currentUserId) { toast.error("Sign in to react"); return; }
                  try {
                    const res = await dislikeForumNode(nodePath, currentUserId);
                    setLikes(res.likes);
                    setDislikes(res.dislikes);
                  } catch {}
                }}
              >
                <ThumbsDown className="h-3 w-3" />{dislikes}
              </Button>
              {currentUserId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                  onClick={() => onSetActive(isActive ? null : reply.id!)}
                >
                  <CornerDownRight className="h-3 w-3" />
                  Reply
                </Button>
              )}
              {currentUserId === reply.userid && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-destructive"
                  onClick={() => onDeleteRequest(nodePath, "reply")}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          {/* Inline reply form */}
          {isActive && currentUserId && (
            <div className="mt-3 pt-3 border-t border-border">
              <Textarea
                placeholder={`Reply to ${reply.userName}...`}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={3}
                maxLength={1000}
                className="bg-background border-border text-sm mb-2"
                autoFocus
              />
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => { onSetActive(null); setReplyText(""); }}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSubmit} disabled={submitting || !replyText.trim()}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {submitting ? "Posting..." : "Reply"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nested replies */}
      {nestedReplies.length > 0 && (
        <div className="mt-2 space-y-2">
          {nestedReplies.map((nested) => (
            <ReplyThread
              key={nested.id}
              reply={nested}
              nodePath={`${nodePath}/replies/${nested.id}`}
              replyParentId={`${replyParentId}/replies/${nested.id}`}
              currentUserId={currentUserId}
              currentUserName={currentUserName}
              isAnonymous={isAnonymous}
              postTitle={postTitle}
              activeReplyId={activeReplyId}
              onSetActive={onSetActive}
              onRefresh={onRefresh}
              onDeleteRequest={onDeleteRequest}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const Post = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  const [post, setPost] = useState<ForumPost | null>(location.state?.post ?? null);
  const [replies, setReplies] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ path: string; label: string } | null>(null);

  const loadReplies = async () => {
    if (!id) return;
    const r = await getPostReplies(id);
    setReplies(r);
  };

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setIsLoading(true);
      try {
        const [p, r] = await Promise.all([
          post ? Promise.resolve(post) : getPostById(id),
          getPostReplies(id),
        ]);
        if (!p) { navigate("/forum"); return; }
        setPost(p);
        setReplies(r);
      } catch {
        toast.error("Failed to load post");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [id]);

  const handleTopLevelReply = async () => {
    if (!replyText.trim()) { toast.error("Reply cannot be empty"); return; }
    if (!currentUser) { toast.error("Sign in to reply"); return; }
    setSubmitting(true);
    try {
      const name = currentUser.isAnonymous ? "Anonymous" : currentUser.name;
      await createOrUpdateForumPost(
        { title: post!.title, post: replyText.trim(), parentid: id, isReply: true },
        { name, id: currentUser.id }
      );
      setReplyText("");
      await loadReplies();
      toast.success("Reply posted!");
    } catch {
      toast.error("Failed to post reply");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async () => {
    if (!post?.id) return;
    if (!currentUser) { toast.error("Sign in to react"); return; }
    try {
      const res = await likeForumPost(post.id, currentUser.id);
      setPost((p) => p ? { ...p, likes: res.likes, dislikes: res.dislikes } : p);
    } catch {
      toast.error("Failed to like post");
    }
  };

  const handleDislike = async () => {
    if (!post?.id) return;
    if (!currentUser) { toast.error("Sign in to react"); return; }
    try {
      const res = await dislikeForumPost(post.id, currentUser.id);
      setPost((p) => p ? { ...p, likes: res.likes, dislikes: res.dislikes } : p);
    } catch {
      toast.error("Failed to dislike post");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !currentUser) return;
    try {
      await deleteForumNode(deleteTarget.path, currentUser.id);
      if (deleteTarget.label === "post") {
        toast.success("Post deleted");
        navigate("/forum");
      } else {
        toast.success("Reply deleted");
        await loadReplies();
      }
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </main>
      </div>
    );
  }

  if (!post) return null;

  const totalReplies = (list: ForumPost[]): number =>
    list.reduce((sum, r) => sum + 1 + totalReplies(Object.values(r.replies || {})), 0);

  const postSnippet = post.post ? post.post.slice(0, 155) + (post.post.length > 155 ? "…" : "") : undefined;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={post.title}
        description={postSnippet}
        url={`/post/${id}`}
        type="article"
      />
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 py-8">

          <Button variant="ghost" className="-ml-2 mb-4" onClick={() => navigate("/forum")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to forum
          </Button>

          {/* Main post */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <h1 className="text-2xl font-bold text-foreground mb-4">{post.title}</h1>
              <p className="text-foreground leading-relaxed whitespace-pre-wrap mb-6">{post.post}</p>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-xs">
                      {post.userName?.charAt(0).toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <Link to={`/user/${post.userid}`} className="font-medium text-foreground hover:underline">
                    {post.userName}
                  </Link>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatRelativeTime(post.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="gap-1.5" onClick={handleLike}>
                    <ThumbsUp className="h-4 w-4" />
                    {post.likes || 0}
                  </Button>
                  <Button variant="ghost" size="sm" className="gap-1.5" onClick={handleDislike}>
                    <ThumbsDown className="h-4 w-4" />
                    {post.dislikes || 0}
                  </Button>
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MessageCircle className="h-4 w-4" />
                    {totalReplies(replies)}
                  </span>
                  {currentUser?.id === post.userid && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive h-8 w-8"
                      onClick={() => setDeleteTarget({ path: `forums/${post.id}`, label: "post" })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Replies */}
          <h2 className="text-lg font-semibold mb-4 text-foreground">
            {totalReplies(replies)} {totalReplies(replies) === 1 ? "Reply" : "Replies"}
          </h2>

          <div className="space-y-3 mb-6">
            {replies.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No replies yet — be the first!
              </p>
            ) : (
              replies.map((reply) => (
                <ReplyThread
                  key={reply.id}
                  reply={reply}
                  nodePath={`forums/${id}/replies/${reply.id}`}
                  replyParentId={`${id}/replies/${reply.id}`}
                  currentUserId={currentUser?.id}
                  currentUserName={currentUser?.name}
                  isAnonymous={currentUser?.isAnonymous}
                  postTitle={post.title}
                  activeReplyId={activeReplyId}
                  onSetActive={setActiveReplyId}
                  onRefresh={loadReplies}
                  onDeleteRequest={(path, label) => setDeleteTarget({ path, label })}
                />
              ))
            )}
          </div>

          {/* Top-level reply box */}
          {currentUser ? (
            <Card>
              <CardContent className="p-4">
                <p className="text-sm font-medium mb-3">Leave a reply</p>
                <Textarea
                  placeholder="Share your thoughts..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={4}
                  maxLength={1000}
                  className="bg-background border-border mb-3"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{replyText.length}/1000</span>
                  <Button onClick={handleTopLevelReply} disabled={submitting || !replyText.trim()} size="sm">
                    <Send className="mr-2 h-4 w-4" />
                    {submitting ? "Posting..." : "Reply"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-6 text-center text-muted-foreground text-sm">
                <Link to="/" className="text-primary hover:underline font-medium">Sign in</Link> to leave a reply.
              </CardContent>
            </Card>
          )}

        </div>
      </main>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {deleteTarget?.label}?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
    </div>
  );
};

export default Post;
