import React from "react";
import { NavLink } from "react-router";
import { MessageCircle, User } from "lucide-react";
import { cn } from "./utils";

const navItems = [
  {
    to: "/",
    label: "Chats",
    icon: MessageCircle,
    end: true,
  },
  {
    to: "/profile",
    label: "Profile",
    icon: User,
  },
];

export function BottomNav() {
  return (
    <div className="fixed bottom-4 left-0 right-0 z-50 flex justify-center md:hidden pointer-events-none">
      <nav className="pointer-events-auto flex items-center gap-6 rounded-full border border-white/10 bg-zinc-900/80 px-6 py-3 shadow-lg backdrop-blur-xl">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "flex min-w-[88px] items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-500 text-white"
                  : "text-zinc-400 hover:text-white",
              )
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
