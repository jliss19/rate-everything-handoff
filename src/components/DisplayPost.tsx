import {
  ForumPost,
  getAllForumsForTag,
  getUserForumPosts,
  getForumWithReplies,
  createOrUpdateForumPost,
  postWithRepliesToArray,
} from "@/lib/database";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { MessageCircle, ThumbsUp, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { convertFirebaseUser } from "@/lib/user";
import { useAuth } from "@/lib/auth";

interface PostParams {
  Post: ForumPost;
}

export const DisplayPost = ({ Post }: PostParams) => {
  const [postAndReplies, setPostAndReplies] = useState([]);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [selectedPost, setSelectedPost] = useState<ForumPost | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const { user, logout } = useAuth();
  const currentUser = user ? convertFirebaseUser(user) : null;

  function arrayLen(post: ForumPost): number {
    return 0;
  }

  const handleReply = async (p: ForumPost) => {
    if (!replyContent.trim()) {
      toast.error("Please enter a reply");
      return;
    }
    let u : string;
    if(currentUser.isAnonymous){ u = "Anonymous" } else { u = currentUser.name }
    const newPost = await createOrUpdateForumPost(
      {
        title: newPostTitle,
        post: replyContent,
        parentid: p.id,
        isReply: true,
      },
      {
        name: u,
        id: currentUser.id,
      }
    );
    console.log("Created or updated post with ID:", newPost);
  };
  /*
  function makeArray(post: ForumPost): ForumPost[] {
    for (let i: number = 0; i < arrayLen(post); i++) {
      allposts[i] = post.replies[i];
      if (post.replies[i].replies) {
        allposts.push(...makeArray(post.replies[i]));
      }
    }
  }
  */

  useEffect(() => {
    const arr = postWithRepliesToArray(Post);
    setPostAndReplies([...arr]);
  }, [Post]);
  if (postAndReplies.length != 0) {
    return (
      <div className="grid gap-3">
        <div className="flex justify-center items-center">
          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-2 w-2" />
                Reply
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>Write your reply</DialogTitle>
                <DialogDescription>
                  Share your thoughts or start a discussion
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Input
                    placeholder="Post title"
                    value={newPostTitle}
                    onChange={(e) => setNewPostTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Textarea
                    placeholder="What's on your mind?"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    rows={6}
                  />
                </div>
                <Button
                  onClick={() => {
                    handleReply(Post);
                    setIsCreateDialogOpen(false);
                    window.location.reload();
                  }}
                  className="w-full"
                >
                  Reply
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        {postAndReplies.map((postAndReplies) => (
          <Card
            key={postAndReplies.id}
            className="bg-card border-border hover:border-primary transition-colors cursor-pointer"
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-foreground hover:text-primary transition-colors">
                      {postAndReplies.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    {postAndReplies.post}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="font-medium">
                      {postAndReplies.userName}
                    </span>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span className="text-xs">
                        {postAndReplies.updatedAt}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MessageCircle className="h-4 w-4" />
                    <span>{arrayLen(postAndReplies)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsUp className="h-4 w-4" />
                    <span>{postAndReplies.likes}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="items-center">
      <div className="flex justify-center items-center">
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-2 w-2" />
              Reply
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Write your reply</DialogTitle>
              <DialogDescription>
                Share your thoughts or start a discussion
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Input
                  placeholder="Post title"
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                />
              </div>
              <div>
                <Textarea
                  placeholder="What's on your mind?"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  rows={6}
                />
              </div>
              <Button
                onClick={() => {
                  handleReply(Post);
                  setIsCreateDialogOpen(false);
                  window.location.reload();
                }}
                className="w-full"
              >
                Reply
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="p-2">
        <p>Looks like there is no replies. Be the first to reply!</p>
      </div>
    </div>
  );
};
