import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CreditCard,
  FolderOpen,
  Images,
  LayoutDashboard,
  LogOut,
  Megaphone,
  PartyPopper,
  Settings,
  TicketPercent,
  MessageCircle,
  Package,
  RotateCcw,
  Search,
  ShoppingCart,
  Star,
  type LucideIcon,
} from "lucide-react";
import { useLogo } from "@/lib/branding";
import { cn } from "@/lib/utils";

export type AdminSection =
  | "dashboard"
  | "orders"
  | "products"
  | "categories"
  | "after-sales"
  | "banner"
  | "slides"
  | "reviews"
  | "payments"
  | "whatsapp"
  | "coupons"
  | "festive"
  | "store-settings";

type Item = { id: AdminSection; label: string; icon: LucideIcon };

export const FREQUENT_ITEMS: Item[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: FolderOpen },
  { id: "after-sales", label: "Returns & Policy", icon: RotateCcw },
];

export const MORE_ITEMS: Item[] = [
  { id: "festive", label: "Festive Sale", icon: PartyPopper },
  { id: "coupons", label: "Coupons", icon: TicketPercent },
  { id: "banner", label: "Banner & Offers", icon: Megaphone },
  { id: "slides", label: "Home Slides", icon: Images },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "payments", label: "Payments & Email", icon: CreditCard },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "store-settings", label: "Logo, Shipping & Pages", icon: Settings },
];

export const ALL_ITEMS = [...FREQUENT_ITEMS, ...MORE_ITEMS];

export function AdminSidebar({
  section,
  onSelect,
  email,
  onSignOut,
}: {
  section: AdminSection;
  onSelect: (s: AdminSection) => void;
  email: string;
  onSignOut: () => void;
}) {
  const [query, setQuery] = useState("");
  const logo = useLogo();
  const q = query.trim().toLowerCase();
  const match = (i: Item) => !q || i.label.toLowerCase().includes(q);
  const frequent = FREQUENT_ITEMS.filter(match);
  const more = MORE_ITEMS.filter(match);

  const renderItem = (item: Item) => {
    const active = item.id === section;
    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => onSelect(item.id)}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors",
            active
              ? "bg-primary font-medium text-primary-foreground shadow-sm"
              : "text-sidebar-foreground hover:bg-sidebar-accent",
          )}
        >
          <item.icon className="h-[18px] w-[18px] shrink-0" />
          <span>{item.label}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-4">
        <img src={logo} alt="The Goddess Aura" className="logo-ink h-10 w-auto" />
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold">The Goddess Aura</p>
          <p className="text-xs text-muted-foreground">Admin Panel</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Site
        </Link>

        <label className="mt-3 flex items-center gap-2 rounded-lg bg-accent px-3 py-2.5 text-sm">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search menu"
            className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>

        {frequent.length > 0 && (
          <>
            <p className="mt-5 px-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Frequently used
            </p>
            <ul className="mt-2 space-y-1">{frequent.map(renderItem)}</ul>
          </>
        )}
        {more.length > 0 && (
          <>
            <div className="my-4 border-t border-sidebar-border" />
            <ul className="space-y-1">{more.map(renderItem)}</ul>
          </>
        )}
        {frequent.length === 0 && more.length === 0 && (
          <p className="mt-5 px-3 text-sm text-muted-foreground">No menu matches.</p>
        )}
      </div>

      <div className="border-t border-sidebar-border px-5 py-4">
        <p className="truncate text-sm text-muted-foreground">{email}</p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-3 flex items-center gap-2 text-sm font-medium text-destructive hover:underline"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
