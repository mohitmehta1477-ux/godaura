import { createFileRoute, Link } from "@tanstack/react-router";
import { useCart, formatPrice } from "@/lib/cart";
import { amountForFreeShipping, useOrderQuote } from "@/lib/pricing";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Your bag — The Goddess Aura" },
      { name: "description", content: "Review the jewellery in your shopping bag before checkout." },
      { property: "og:title", content: "Your bag — The Goddess Aura" },
      { property: "og:description", content: "Review your jewellery selection before checkout." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, setQuantity, remove, total } = useCart();
  const { data: quote } = useOrderQuote(items);
  const more = quote ? amountForFreeShipping(quote.subtotal, quote.free_shipping_threshold) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-16">
      <h1 className="font-display text-4xl">Your bag</h1>
      <div className="gold-rule mt-4" />

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-muted-foreground">Your bag is empty.</p>
          <Button asChild className="mt-6">
            <Link to="/shop">Start shopping</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-10 divide-y divide-border border-y border-border">
            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-5 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-4">
                <img
                  src={item.image_url || "/images/p1.jpg"}
                  alt={item.name}
                  loading="lazy"
                  className="h-[72px] w-[72px] shrink-0 object-cover sm:h-24 sm:w-24"
                />
                <div className="min-w-0">
                  <Link to="/product/$slug" params={{ slug: item.slug }} className="font-display text-lg">
                    {item.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">{formatPrice(item.price)}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center border border-border">
                      <Button variant="ghost" size="icon" aria-label={`Decrease ${item.name} quantity`} onClick={() => setQuantity(item.id, item.quantity - 1)}><Minus /></Button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <Button variant="ghost" size="icon" aria-label={`Increase ${item.name} quantity`} onClick={() => setQuantity(item.id, item.quantity + 1)}><Plus /></Button>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`}
                      className="shrink-0 text-muted-foreground"
                      onClick={() => remove(item.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <p className="col-start-2 text-sm font-medium sm:col-start-auto">{formatPrice(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-end gap-4">
            <p className="text-lg">
              Subtotal <span className="ml-4 font-display text-2xl">{formatPrice(total)}</span>
            </p>
            {quote ? (
              <p className="text-sm text-muted-foreground">
                {quote.shipping_fee > 0
                  ? `Shipping ${formatPrice(quote.shipping_fee)} · add ${formatPrice(more)} more for free shipping`
                  : "You get free shipping"}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">Have a coupon? Apply it at checkout.</p>
            <Button asChild size="lg">
              <Link to="/checkout">Proceed to checkout</Link>
            </Button>
            <p className="text-sm font-medium text-primary">No login needed — guest checkout</p>

          </div>
        </>
      )}
    </div>
  );
}
