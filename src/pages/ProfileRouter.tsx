import { useMemo } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import Profile from "./Profile";
import PublicProfile from "./PublicProfile";

const ProfileRouter = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  if (!userId) return <Navigate to="/" replace />;
  if (currentUser?.id === userId) return <Profile />;
  return <PublicProfile />;
};

export default ProfileRouter;
