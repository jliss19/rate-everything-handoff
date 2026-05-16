import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Footer } from "@/components/Footer";
import Header from "@/components/Header";
import { Shield } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { convertFirebaseUser } from "@/lib/user";
import {
  getUserProfile,
  updatePrivacySettings,
  PrivacySettings,
  DEFAULT_PRIVACY,
} from "@/lib/database";
import { toast } from "sonner";

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}

const ToggleRow = ({ label, description, checked, onChange }: ToggleRowProps) => (
  <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
    <div>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none ${
        checked ? "bg-primary" : "bg-muted"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow ring-0 transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

const Settings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = useMemo(() => (user ? convertFirebaseUser(user) : null), [user]);

  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentUser) { navigate("/"); return; }
    getUserProfile(currentUser.id).then((profile) => {
      if (profile?.privacySettings) {
        setPrivacy({ ...DEFAULT_PRIVACY, ...profile.privacySettings });
      }
    });
  }, [currentUser?.id]);

  const handleToggle = async (key: keyof PrivacySettings, val: boolean) => {
    const updated = { ...privacy, [key]: val };
    setPrivacy(updated);
    setSaving(true);
    try {
      await updatePrivacySettings(currentUser!.id, { [key]: val });
      toast.success("Privacy settings saved");
    } catch {
      toast.error("Failed to save settings");
      setPrivacy(privacy);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
          <h1 className="text-2xl font-bold">Settings</h1>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Privacy</h2>
              </div>
              <p className="text-sm text-muted-foreground">Control what others can see on your public profile.</p>
            </CardHeader>
            <CardContent>
              <ToggleRow
                label="Show ratings"
                description="Display your rated items on your public profile"
                checked={privacy.showRatings}
                onChange={(v) => handleToggle("showRatings", v)}
              />
              <ToggleRow
                label="Show bookmarks"
                description="Display your bookmarks list on your public profile"
                checked={privacy.showBookmarks}
                onChange={(v) => handleToggle("showBookmarks", v)}
              />
              <ToggleRow
                label="Show posts"
                description="Display your recent forum posts on your public profile"
                checked={privacy.showPosts}
                onChange={(v) => handleToggle("showPosts", v)}
              />
              <ToggleRow
                label="Show comments"
                description="Display your recent comments on your public profile"
                checked={privacy.showComments}
                onChange={(v) => handleToggle("showComments", v)}
              />
              <ToggleRow
                label="Show items created"
                description="Display items you've created on your public profile"
                checked={privacy.showItems}
                onChange={(v) => handleToggle("showItems", v)}
              />
              {saving && <p className="text-xs text-muted-foreground mt-3">Saving…</p>}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Settings;
