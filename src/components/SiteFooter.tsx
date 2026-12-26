import { Link } from "@tanstack/react-router";
import { useLogo } from "@/lib/branding";
import { formatPrice } from "@/lib/cart";
import { settingAmount, useSettings } from "@/lib/settings";
import { primaryCategories, useCategories } from "@/lib/categories";

export function SiteFooter() {
  const { data: categories = [] } = useCategories();
  const logo = useLogo();
  const setting = useSettings();
  return (
    <footer className="mt-12 border-t border-border bg-secondary/60">
      <div className="mx-auto max-w-6xl px-4 py-9 sm:py-14">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-10">
          {/* Brand — logo on the left, story on the right (stacked on desktop) */}
          <div className="col-span-2 flex items-start gap-4 md:col-span-1 md:block">
            <img
              src={logo}
              alt="The Goddess Aura"
              loading="lazy"
              width={1024}
              height={1024}
              className="logo-ink -mt-2 h-14 w-auto shrink-0 md:-mt-8 md:mb-3 md:block md:h-20"
            />
            <div>
              <p className="text-sm text-muted-foreground">
                Handcrafted artificial jewellery — kundan, polki, meenakari and pearls, made for
                everyday grace and wedding-day glamour.
              </p>
              <p className="mt-3 hidden text-sm font-medium text-gold-soft md:block">
                No login needed — order as a guest.
              </p>
            </div>
          </div>

          {/* Left column — Shop links */}
          <div>
            <p className="eyebrow">Shop</p>
            <div className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/shop">All jewellery</Link>
              {primaryCategories(categories).slice(0, 6).map((category) => (
                <Link key={category.id} to="/category/$slug" params={{ slug: category.slug }}>
                  {category.name}
                </Link>
              ))}
            </div>
            <p className="mt-6 text-sm font-medium text-gold-soft md:hidden">
              No login needed — order as a guest.
            </p>
          </div>

          {/* Right column — Help and contact. On desktop these become two separate columns. */}
          <div className="flex flex-col gap-8 md:contents">
            <div className="min-w-0 text-right md:text-left">
              <p className="eyebrow">Help</p>
              <div className="mt-4 flex flex-col items-end gap-2 text-sm text-muted-foreground md:items-start">
                <Link to="/about">Our story</Link>
                <Link to="/contact">Contact us</Link>
                <Link to="/track-order">Track your order</Link>
                <Link to="/returns">Returns & exchanges</Link>
                <Link to="/shipping-policy">Shipping policy</Link>
                <Link to="/wishlist">Wishlist</Link>
              </div>
            </div>
            <div className="min-w-0 text-right md:text-left">
              <p className="eyebrow">Reach us</p>
              <div className="mt-4 flex flex-col items-end gap-2 text-sm text-muted-foreground md:items-start">
                <a className="max-w-full break-all leading-6" href="mailto:care@thegoddessaura.com">care@thegoddessaura.com</a>
                <span>Mon – Sat, 10am – 7pm IST</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar — every line has something on the left and on the right */}
        <div className="mt-12 grid grid-cols-2 items-baseline gap-x-4 gap-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} The Goddess Aura. All rights reserved.</p>
          <span className="text-right">
            Developed by{" "}
            <a
              href="https://www.digitaltank.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline-offset-2 hover:underline"
            >
              DigitalTank
            </a>
          </span>
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <Link to="/privacy-policy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/shipping-policy">Shipping</Link>
          </div>
          <span className="text-right">Free shipping on orders above {formatPrice(settingAmount(setting("free_shipping_threshold"), 1499))}</span>
        </div>
      </div>
    </footer>
  );
}
