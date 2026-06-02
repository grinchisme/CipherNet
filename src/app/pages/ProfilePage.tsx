import React from "react";
import { useNavigate } from "react-router";
import { UserAvatar } from "../components/messaging/UserAvatar";
import {
  ArrowLeft,
  User,
  Bell,
  Shield,
  Palette,
  HelpCircle,
  LogOut,
  ChevronRight,
  Edit2,
} from "lucide-react";
import { cn } from "../components/ui/utils";
import { getCurrentUser, logout } from "../../shared/lib/auth";
import type { User as AppUser } from "../types";

function mapAuthUserToUiUser(): AppUser | null {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return null;
  }

  return {
    id: String(currentUser.id),
    username: currentUser.username,
    displayName: currentUser.display_name,
    status: "online",
  };
}

export function ProfilePage() {
  const navigate = useNavigate();
  const user = mapAuthUserToUiUser();

  const settingsSections = [
    {
      title: "Account",
      items: [
        {
          icon: User,
          label: "Edit Profile",
          description: "Change your profile information",
        },
        {
          icon: Shield,
          label: "Privacy & Security",
          description: "Manage your privacy settings",
        },
      ],
    },
    {
      title: "Preferences",
      items: [
        {
          icon: Bell,
          label: "Notifications",
          description: "Configure notification settings",
        },
        {
          icon: Palette,
          label: "Appearance",
          description: "Customize the app appearance",
        },
      ],
    },
    {
      title: "Support",
      items: [
        {
          icon: HelpCircle,
          label: "Help & Support",
          description: "Get help and contact support",
        },
      ],
    },
  ];

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a0a]">
        <div className="text-center">
          <p className="text-sm text-[#fbbf24]">CipherNet session not found.</p>
          <button
            onClick={() => navigate("/login")}
            className="mt-4 rounded-lg bg-[#fbbf24] px-4 py-2 text-sm font-medium text-[#0a0a0a]"
          >
            Go to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a]">
      {/* Header */}
      <div className="h-16 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f] px-4 flex items-center gap-3 flex-shrink-0">
        <button
          onClick={() => navigate("/")}
          className="p-2 hover:bg-[rgba(251,191,36,0.1)] rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-[#fbbf24]" />
        </button>
        <h2 className="text-lg font-medium text-[#e5e5e5]">
          Profile & Settings
        </h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Profile section */}
        <div className="p-6 border-b border-[rgba(251,191,36,0.1)] bg-[#0f0f0f]">
          <div className="flex items-start gap-4">
            <UserAvatar user={user} size="xl" showStatus />
            <div className="flex-1">
              <h3 className="text-xl font-medium text-[#e5e5e5] mb-1">
                {user.displayName}
              </h3>
              <p className="text-sm text-[#737373] mb-2">@{user.username}</p>
              {user.bio && (
                <p className="text-sm text-[#e5e5e5] mb-3">{user.bio}</p>
              )}
              <button
                type="button"
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-all inline-flex items-center gap-2",
                  "bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.3)]",
                  "hover:bg-[rgba(251,191,36,0.15)] text-[#fbbf24]",
                )}
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        {/* Settings sections */}
        <div className="p-4 space-y-6">
          {settingsSections.map((section) => (
            <div key={section.title}>
              <h4 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3 px-2">
                {section.title}
              </h4>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <button
                    key={item.label}
                    className={cn(
                      "w-full px-4 py-4 flex items-center gap-3 rounded-lg",
                      "hover:bg-[rgba(251,191,36,0.05)] transition-colors",
                      "group",
                    )}
                  >
                    <div className="w-10 h-10 rounded-lg bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.2)] flex items-center justify-center flex-shrink-0 group-hover:border-[rgba(251,191,36,0.3)] transition-colors">
                      <item.icon className="w-5 h-5 text-[#fbbf24]" />
                    </div>
                    <div className="flex-1 text-left">
                      <h5 className="text-sm font-medium text-[#e5e5e5]">
                        {item.label}
                      </h5>
                      <p className="text-xs text-[#737373]">
                        {item.description}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#737373] group-hover:text-[#fbbf24] transition-colors flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Logout button */}
          <div className="pt-4 border-t border-[rgba(251,191,36,0.1)]">
            <button
              onClick={() => logout()}
              className={cn(
                "w-full px-4 py-4 flex items-center gap-3 rounded-lg",
                "hover:bg-[rgba(239,68,68,0.1)] transition-colors",
                "group",
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] flex items-center justify-center flex-shrink-0 group-hover:border-[rgba(239,68,68,0.3)] transition-colors">
                <LogOut className="w-5 h-5 text-[#ef4444]" />
              </div>
              <div className="flex-1 text-left">
                <h5 className="text-sm font-medium text-[#ef4444]">Logout</h5>
                <p className="text-xs text-[#737373]">
                  Sign out of your account
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-6 text-center border-t border-[rgba(251,191,36,0.1)] mt-8">
          <p className="text-xs text-[#737373] mb-1">
            CipherNet Terminal v1.0.0
          </p>
          <p className="text-xs text-[#737373]">
            Build 20260402 - Encrypted Communication
          </p>
        </div>
      </div>
    </div>
  );
}
