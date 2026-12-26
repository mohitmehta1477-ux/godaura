import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCart, formatPrice } from "@/lib/cart";
import { amountForFreeShipping, useOrderQuote } from "@/lib/pricing";
import { TicketPercent, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deliverySchema } from "@/lib/orders";
import { OrderTracking } from "@/components/OrderTracking";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { notifyOrderPlaced, createRazorpayOrder, verifyRazorpayPayment } from "@/lib/store.functions";

type RzpResponse = { razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } } }
function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Checkout — The Goddess Aura" },
      {
        name: "description",
        content: "Enter your delivery details and place your jewellery order — no login required.",
      },
      { property: "og:title", content: "Checkout — The Goddess Aura" },
      { property: "og:description", content: "Guest checkout, no account needed." },
    ],
  }),
  component: Checkout,
});


function Checkout() {
  const { items, total, clear } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const { data: quote, isFetching: quoting } = useOrderQuote(items, coupon);
  const couponError = coupon && quote && !quoting ? quote.coupon_error : "";
  const appliedCoupon = coupon && quote && !quote.coupon_error ? quote.coupon_code : "";
  const payable = quote?.total ?? total;
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState<{ id: string; tracking_code: string; total: number } | null>(null);
  const notifyFn = useServerFn(notifyOrderPlaced);
  const createRzpFn = useServerFn(createRazorpayOrder);
  const verifyRzpFn = useServerFn(verifyRazorpayPayment);
  const { data: methods } = useQuery({
    queryKey: ["payment-methods"],
    queryFn: async () => {
      const [cod, rzp] = await Promise.all([
        supabase.rpc("payment_method_enabled", { m: "cod" }),
        supabase.rpc("payment_method_enabled", { m: "razorpay" }),
      ]);
      return { cod: !!cod.data, razorpay: !!rzp.data };
    },
  });
  const [method, setMethod] = useState<"cod" | "razorpay" | null>(null);
  const selected = method ?? (methods?.cod ? "cod" : methods?.razorpay ? "razorpay" : null);
  const [form, setForm] = useState({
    customer_name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
  });

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setSaving(true);
    try {
      if (!selected) throw new Error("No payment method is available right now");
      const details = { ...deliverySchema.parse(form), payment_method: selected, coupon_code: appliedCoupon };
      const { data, error } = await supabase.rpc("checkout_order", { details, cart: items.map(i => ({ product_id: i.id, quantity: i.quantity })) });
      if (error) throw error;
      const order = z.object({ id: z.string().uuid(), tracking_code: z.string().uuid(), total: z.number() }).parse(data);
      const ref = { orderId: order.id, trackingCode: order.tracking_code };
      clear();
      if (selected === "cod") {
        setConfirmation(order);
        toast.success("Order placed! We'll call you to confirm.");
        notifyFn({ data: ref }).catch(() => {});
        return;
      }
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Could not load payment window");
      const rzp = await createRzpFn({ data: ref });
      await new Promise<void>((resolve) => {
        const w = new window.Razorpay!({
          key: rzp.keyId, order_id: rzp.razorpayOrderId, amount: rzp.amount, currency: "INR",
          name: "The Goddess Aura", prefill: { name: rzp.name, email: rzp.email, contact: rzp.phone },
          handler: async (r: RzpResponse) => {
            try {
              await verifyRzpFn({ data: { ...ref, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature } });
              toast.success("Payment successful! Order confirmed.");
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Payment verification failed");
            }
            resolve();
          },
          modal: { ondismiss: () => { toast.error("Payment not completed. Your order is saved as unpaid."); resolve(); } },
        });
        w.open();
      });
      setConfirmation(order);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place the order");
    } finally {
      setSaving(false);
    }
  }

  if (confirmation) return <section className="mx-auto max-w-2xl px-4 py-12"><p className="eyebrow">Thank you</p><h1 className="mt-2 text-3xl">Order placed</h1><p className="mt-4 text-sm">Save your order ID and private tracking code for future tracking.</p><div className="my-6 border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Guest tracking code</p><p className="mt-2 break-all font-mono text-sm">{confirmation.tracking_code}</p><Button className="mt-4" variant="outline" onClick={async () => { await navigator.clipboard.writeText(`Order ID: ${confirmation.id}\nTracking code: ${confirmation.tracking_code}`); toast.success("Tracking details copied"); }}>Copy tracking details</Button></div><OrderTracking orderId={confirmation.id} code={confirmation.tracking_code} /></section>;

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-muted-foreground">Your bag is empty.</p>
        <Button asChild className="mt-6">
          <Link to="/shop">Start shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 py-16 md:grid-cols-[1.2fr_0.8fr]">
      <form onSubmit={placeOrder} className="space-y-5">
        <div>
          <h1 className="font-display text-4xl">Delivery details</h1>
          <div className="gold-rule mt-4" />
          <div className="mt-5 border border-primary/30 bg-primary/5 p-4">
            <p className="text-sm font-medium text-primary">
              {user ? `Signed in as ${user.email}` : "Guest checkout — no account required."}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Just fill in your delivery details and choose how you'd like to pay.
            </p>
          </div>
          {!user && <Button asChild variant="outline" className="mt-4"><Link to="/auth" search={{ redirect: "checkout" }}>Sign in to checkout</Link></Button>}
        </div>

        {(
          [
            ["customer_name", "Full name"],
            ["email", "Email"],
            ["phone", "Phone number"],
            ["address", "Address"],
            ["city", "City"],
            ["pincode", "PIN code"],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              required
              maxLength={key === "address" ? 500 : key === "email" ? 255 : key === "phone" ? 20 : 100}
              pattern={key === "pincode" ? "[0-9]{6}" : undefined}
              type={key === "email" ? "email" : "text"}
              value={form[key]}
              onChange={(e) => update(key, e.target.value)}
            />
          </div>
        ))}
        <div className="space-y-2">
          <Label>Payment method</Label>
          {methods && !methods.cod && !methods.razorpay && <p className="text-sm text-destructive">No payment method is available right now.</p>}
          {methods?.cod && <label className="flex cursor-pointer items-center gap-3 border border-border p-3 text-sm"><input type="radio" name="pay" checked={selected === "cod"} onChange={() => setMethod("cod")} /> Cash on delivery</label>}
          {methods?.razorpay && <label className="flex cursor-pointer items-center gap-3 border border-border p-3 text-sm"><input type="radio" name="pay" checked={selected === "razorpay"} onChange={() => setMethod("razorpay")} /> Pay online — UPI, cards, netbanking (Razorpay)</label>}
        </div>
        <Button type="submit" size="lg" disabled={saving || !selected} className="w-full">
          {saving ? "Placing order…" : `Place order · ${formatPrice(payable)}`}
        </Button>
        <Link to="/returns" className="block text-sm underline">Return & exchange policy</Link>
      </form>

      <aside className="h-fit border border-border bg-card p-6">
        <h2 className="font-display text-2xl">Order summary</h2>
        <div className="mt-6 space-y-4">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between gap-4 text-sm">
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 border-t border-border pt-4">
          {appliedCoupon ? (
            <div className="flex items-center justify-between gap-2 border border-primary/40 bg-primary/5 px-3 py-2 text-sm">
              <span className="flex items-center gap-2"><TicketPercent className="h-4 w-4 text-primary" /><b className="tracking-wider">{appliedCoupon}</b> applied</span>
              <button type="button" aria-label="Remove coupon" onClick={() => { setCoupon(""); setCouponInput(""); }} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => { e.preventDefault(); setCoupon(couponInput.trim().toUpperCase()); }}
            >
              <Input aria-label="Coupon code" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} />
              <Button type="submit" variant="outline" disabled={!couponInput.trim() || quoting}>Apply</Button>
            </form>
          )}
          {couponError ? <p role="alert" className="mt-2 text-xs text-destructive">{couponError}</p> : null}
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(quote?.subtotal ?? total)}</dd></div>
          {quote && quote.discount > 0 ? <div className="flex justify-between text-primary"><dt>Coupon discount</dt><dd>− {formatPrice(quote.discount)}</dd></div> : null}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{quote ? (quote.shipping_fee > 0 ? formatPrice(quote.shipping_fee) : "Free") : "…"}</dd></div>
        </dl>
        {quote && quote.shipping_fee > 0 && amountForFreeShipping(quote.subtotal - quote.discount, quote.free_shipping_threshold) > 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">Add {formatPrice(amountForFreeShipping(quote.subtotal - quote.discount, quote.free_shipping_threshold))} more for free shipping.</p>
        ) : null}
        <div className="mt-4 flex justify-between border-t border-border pt-4">
          <span>Total</span>
          <span className="font-display text-xl">{formatPrice(payable)}</span>
        </div>
      </aside>
    </div>
  );
}
