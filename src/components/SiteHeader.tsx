import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Heart, LogOut, Menu, Package, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/lib/cart";
import { useSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { useLogo } from "@/lib/branding";
import { useWishlist } from "@/lib/wishlist";
import { primaryCategories, useCategories } from "@/lib/categories";

const links = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const { count } = useCart();
  const logo = useLogo();
  const { count: savedCount } = useWishlist();
  const { user, isAdmin } = useAuth();
  const setting = useSettings();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: allCategories = [] } = useCategories();
  const categories = primaryCategories(allCategories);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 header-texture text-cream">
      <div className="flex h-8 items-center justify-center bg-topbar text-center text-[0.6rem] tracking-[0.1em] text-cream uppercase sm:text-[0.7rem] sm:tracking-[0.2em]">
        <span className="px-2">
          {setting("announcement")}
          <span className="hidden sm:inline"> · No login needed to order</span>
        </span>
      </div>
      <div>
        <div className="mx-auto grid h-[52px] max-w-6xl grid-cols-[minmax(44px,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-3 sm:h-16 sm:gap-4 sm:px-4 md:flex md:justify-between">
        <Button variant="ghost" size="icon"
          className="h-11 w-11 text-cream hover:bg-cream/10 hover:text-cream md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Link to="/" aria-label="The Goddess Aura — home" className="shrink-0">
          <img
            src={logo}
            alt="The Goddess Aura"
            className="logo-gold h-9 w-auto sm:h-12"
          />
        </Link>

        <nav className="hidden items-center gap-8 text-sm tracking-wide md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-cream/75 transition-colors hover:text-cream"
              activeProps={{ className: "text-cream" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {l.label}
            </Link>
          ))}
          <div className="group relative">
            <button className="flex items-center gap-1 text-cream/75 transition-colors hover:text-cream">
              Categories <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <div className="invisible absolute top-full left-1/2 z-50 min-w-48 -translate-x-1/2 pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="header-texture border border-white/10 py-2 shadow-lg">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    to="/category/$slug"
                    params={{ slug: c.slug }}
                    className="block px-5 py-2 text-sm text-cream/70 transition-colors hover:bg-white/10 hover:text-cream"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>

        <div className="flex min-w-0 shrink-0 items-center justify-end gap-0 sm:gap-1">
          {isAdmin ? (
            <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
              <Link to="/admin">Admin</Link>
            </Button>
          ) : null}
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
                <Link to="/orders" aria-label="My orders"><Package className="h-5 w-5 sm:hidden" /><span className="hidden sm:inline">My orders</span></Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out" className="h-11 px-2 sm:px-3">
                <LogOut className="h-5 w-5 sm:hidden" /><span className="hidden sm:inline">Sign out</span>
              </Button>
            </>
          ) : (
            <Button asChild variant="ghost" size="icon" aria-label="Sign in" className="h-11 w-11 hover:bg-cream/10 hover:text-cream">
              <Link to="/auth">
                <User className="h-5 w-5" />
              </Link>
            </Button>
          )}
          <Link to="/shop" aria-label="Search jewellery" className="flex h-11 w-10 shrink-0 items-center justify-center sm:w-11">
            <Search className="h-5 w-5" />
          </Link>
          <Link to="/wishlist" aria-label={`Wishlist${savedCount ? `, ${savedCount} saved` : ""}`} className="relative hidden h-11 w-11 shrink-0 items-center justify-center sm:flex">
            <Heart className="h-5 w-5" />
            {savedCount > 0 ? (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6rem] text-primary-foreground">
                {savedCount}
              </span>
            ) : null}
          </Link>
          <Link to="/cart" className="relative flex h-11 w-11 shrink-0 items-center justify-center" aria-label="Cart">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 ? (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6rem] text-primary-foreground">
                {count}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
      </div>

      {open && typeof document !== "undefined"
        ? createPortal(
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setOpen(false)}
          />
          <nav className="absolute left-0 top-0 flex h-full w-[82%] max-w-xs flex-col header-texture text-cream shadow-2xl animate-slide-in-left">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <img src={logo} alt="The Goddess Aura" className="logo-gold h-12 w-auto" />
              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="rounded-full border border-white/15 p-2 text-cream/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
              {links.map((l, i) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-b border-white/10 py-4 font-serif text-lg tracking-wide text-cream animate-menu-item"
                  style={{ animationDelay: `${60 + i * 50}ms` }}
                  activeProps={{ className: "text-gold" }}
                  activeOptions={{ exact: l.to === "/" }}
                >
                  {l.label}
                  <ChevronRight className="h-4 w-4 text-gold/70" />
                </Link>
              ))}
              <details className="group border-b border-white/10">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-serif text-lg tracking-wide text-cream">
                  Categories
                  <ChevronDown className="h-4 w-4 text-gold/70 transition-transform group-open:rotate-180" />
                </summary>
                <div className="flex flex-col gap-1 pb-4">
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      to="/category/$slug"
                      params={{ slug: c.slug }}
                      onClick={() => setOpen(false)}
                      className="rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm tracking-wide text-gold"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </details>
              <Link to="/track-order" onClick={() => setOpen(false)} className="border-b border-cream/10 py-4 text-lg text-cream">Track your order</Link>
              <Link to="/wishlist" onClick={() => setOpen(false)} className="flex items-center justify-between border-b border-cream/10 py-4 text-lg text-cream">
                Wishlist
                {savedCount > 0 ? <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{savedCount}</span> : <Heart className="h-4 w-4 text-gold/70" />}
              </Link>
            </div>
            <div className="border-t border-white/10 px-5 py-4 text-center text-[0.65rem] uppercase tracking-[0.2em] text-cream/50">
              Handcrafted with love in India
            </div>
          </nav>
        </div>,
        document.body
      ) : null}
    </header>
  );
}
