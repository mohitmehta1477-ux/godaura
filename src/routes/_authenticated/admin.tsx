import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Menu } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatPrice } from "@/lib/cart";
import { settingDefaults, type SettingKey } from "@/lib/settings";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { OrdersManager } from "@/components/admin/OrdersManager";
import { AfterSalesManager } from "@/components/admin/AfterSalesManager";
import { PaymentEmailSettings } from "@/components/admin/PaymentEmailSettings";
import { WhatsAppSettings } from "@/components/admin/WhatsAppSettings";
import { HeroSlidesManager } from "@/components/admin/HeroSlidesManager";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { ProductCategorySelect } from "@/components/admin/ProductCategorySelect";
import { AdminSidebar, ALL_ITEMS, type AdminSection } from "@/components/admin/AdminSidebar";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { useCategories } from "@/lib/categories";
import { ProductPhotosField } from "@/components/admin/ProductPhotosField";
import { CouponsManager } from "@/components/admin/CouponsManager";
import { FestiveSettings, StoreSettings } from "@/components/admin/StoreSettings";
import { productImages } from "@/lib/product-photos";

const SECTION_IDS = ALL_ITEMS.map((i) => i.id) as string[];

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { section?: AdminSection } => {
    const value = search["section"];
    return typeof value === "string" && SECTION_IDS.includes(value) ? { section: value as AdminSection } : {};
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Admin — The Goddess Aura" },
      { name: "description", content: "Manage products, stock and orders for the The Goddess Aura store." },
      { property: "og:title", content: "Admin — The Goddess Aura" },
      { property: "og:description", content: "Store management dashboard." },
    ],
  }),
  component: Admin,
});

type ProductForm = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compare_at_price: string;
  images: string[];
  category_id: string;
  stock: string;
  is_active: boolean;
  is_featured: boolean;
  rating: string;
  rating_count: string;
};

const emptyForm: ProductForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compare_at_price: "",
  images: [],
  category_id: "",
  stock: "0",
  is_active: true,
  is_featured: false,
  rating: "0",
  rating_count: "0",
};

function Admin() {
  const { isAdmin, loading, user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const section: AdminSection = Route.useSearch().section ?? "dashboard";
  const [menuOpen, setMenuOpen] = useState(false);

  const selectSection = (next: AdminSection) => {
    setMenuOpen(false);
    void navigate({ to: "/admin", search: next === "dashboard" ? {} : { section: next } });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [photosUploading, setPhotosUploading] = useState(false);
  const [banner, setBanner] = useState<Record<string, string> | null>(null);
  const [reviewForm, setReviewForm] = useState({
    customer_name: "",
    location: "",
    rating: 5,
    message: "",
  });



  const { data: categories = [] } = useCategories();

  const { data: products = [] } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: isAdmin,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(product_name,quantity,price)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: isAdmin,
  });

  const saveProduct = useMutation({
    mutationFn: async (values: ProductForm) => {
      const payload = {
        name: values.name,
        slug: values.slug || values.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        description: values.description,
        price: Number(values.price || 0),
        compare_at_price: values.compare_at_price ? Number(values.compare_at_price) : null,
        images: values.images,
        image_url: values.images[0] ?? "",
        category_id: values.category_id || null,
        stock: Number(values.stock || 0),
        is_active: values.is_active,
        is_featured: values.is_featured,
        rating: Math.min(5, Math.max(0, Math.round(Number(values.rating || 0) * 10) / 10)),
        rating_count: Math.max(0, Math.round(Number(values.rating_count || 0))),
      };
      const { error } = values.id
        ? await supabase.from("products").update(payload).eq("id", values.id)
        : await supabase.from("products").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Product saved");
      setForm(emptyForm);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["featured-products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Product deleted");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Order updated");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: settingsRows = [] } = useQuery({
    queryKey: ["site-settings-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key,value");
      if (error) throw error;
      return data ?? [];
    },
    enabled: isAdmin,
  });

  const bannerValues: Record<string, string> =
    banner ??
    (() => {
      const map = { ...settingDefaults } as Record<string, string>;
      for (const row of settingsRows) if (row.value) map[row.key] = row.value;
      return map;
    })();

  const saveBanner = useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const rows = (Object.keys(settingDefaults) as SettingKey[]).map((key) => ({
        key,
        value: values[key] ?? settingDefaults[key],
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase.from("site_settings").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Banner updated");
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      qc.invalidateQueries({ queryKey: ["site-settings-admin"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: isAdmin,
  });

  const saveReview = useMutation({
    mutationFn: async (values: {
      customer_name: string;
      location: string;
      rating: number;
      message: string;
    }) => {
      const { error } = await supabase
        .from("testimonials")
        .insert({ ...values, is_published: true });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Review added");
      setReviewForm({ customer_name: "", location: "", rating: 5, message: "" });
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      qc.invalidateQueries({ queryKey: ["testimonials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleReview = useMutation({
    mutationFn: async ({ id, is_published }: { id: string; is_published: boolean }) => {
      const { error } = await supabase
        .from("testimonials")
        .update({ is_published })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      qc.invalidateQueries({ queryKey: ["testimonials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteReview = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("testimonials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Review deleted");
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      qc.invalidateQueries({ queryKey: ["testimonials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });


  if (loading) return <p className="py-24 text-center text-sm text-muted-foreground">Loading…</p>;

  if (!isAdmin) {
    return (
      <div className="py-24 text-center">
        <h1 className="font-display text-3xl">Admin access only</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This account is not a store admin.
        </p>
        <Link to="/" className="mt-6 inline-block text-sm underline">
          Back to site
        </Link>
      </div>
    );
  }

  const current = ALL_ITEMS.find((i) => i.id === section);
  const sidebar = (
    <AdminSidebar
      section={section}
      onSelect={selectSection}
      email={user?.email ?? ""}
      onSignOut={handleSignOut}
    />
  );

  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 border-r border-sidebar-border lg:block">
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-sidebar px-4 py-3 lg:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open admin menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              {sidebar}
            </SheetContent>
          </Sheet>
          <p className="font-display text-lg font-semibold">{current?.label ?? "Admin"}</p>
        </header>

        <div className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {section !== "dashboard" && (
            <h1 className="mb-6 font-display text-3xl font-semibold normal-case tracking-normal">
              {current?.label}
            </h1>
          )}

          {section === "dashboard" && (
            <AdminDashboard
              orders={orders}
              productCount={products.length}
              categoryCount={categories.length}
              onOpenOrders={() => selectSection("orders")}
            />
          )}

        {section === "categories" && (<div className="space-y-6"><CategoriesManager /></div>)}

        {section === "reviews" && (<div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reviewForm.customer_name.trim() || !reviewForm.message.trim()) {
                toast.error("Name and review text are required");
                return;
              }
              saveReview.mutate(reviewForm);
            }}
          >
            <h2 className="font-display text-2xl">Add a review</h2>
            <div className="space-y-2">
              <Label htmlFor="r-name">Customer name</Label>
              <Input
                id="r-name"
                value={reviewForm.customer_name}
                onChange={(e) => setReviewForm({ ...reviewForm, customer_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-loc">City</Label>
              <Input
                id="r-loc"
                value={reviewForm.location}
                onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-rating">Rating (1-5)</Label>
              <Input
                id="r-rating"
                type="number"
                min={1}
                max={5}
                value={reviewForm.rating}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, rating: Number(e.target.value) || 5 })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-msg">Review</Label>
              <Textarea
                id="r-msg"
                rows={4}
                value={reviewForm.message}
                onChange={(e) => setReviewForm({ ...reviewForm, message: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={saveReview.isPending}>
              Publish review
            </Button>
          </form>

          <div className="border border-border">
            {reviews.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No reviews yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="border-b border-border p-4 last:border-b-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        {r.customer_name}
                        {r.location ? ` · ${r.location}` : ""} · {r.rating}★
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">{r.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {r.is_published ? "Shown on home page" : "Waiting for approval"}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          toggleReview.mutate({ id: r.id, is_published: !r.is_published })
                        }
                      >
                        {r.is_published ? "Hide" : "Approve"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Delete this review?")) deleteReview.mutate(r.id);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>)}

        {section === "banner" && (<div className="max-w-xl">

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveBanner.mutate(bannerValues);
            }}
          >
            {(
              [
                ["announcement", "Top announcement bar"],
                ["offer_strip", "Offer strip on home page"],
                ["usp_1", "Trust point 1"],
                ["usp_2", "Trust point 2"],
                ["usp_3", "Trust point 3"],
                ["usp_4", "Trust point 4"],
                ["reviews_title", "Reviews section heading"],
                ["reviews_subtitle", "Reviews section subtext"],

              ] as [SettingKey, string][]
            ).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key}>{label}</Label>
                {key === "hero_subtitle" ? (
                  <Textarea
                    id={key}
                    value={bannerValues[key] ?? ""}
                    onChange={(e) => setBanner({ ...bannerValues, [key]: e.target.value })}
                  />
                ) : (
                  <Input
                    id={key}
                    value={bannerValues[key] ?? ""}
                    onChange={(e) => setBanner({ ...bannerValues, [key]: e.target.value })}
                  />
                )}
              </div>
            ))}
            <Button type="submit" disabled={saveBanner.isPending}>
              Save banner
            </Button>
          </form>
        </div>)}

        {section === "slides" && (<div className="space-y-6">
          <HeroSlidesManager />
        </div>)}

        {section === "products" && (<div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <form
            className="h-fit space-y-4 border border-border bg-card p-6"
            onSubmit={(e) => {
              e.preventDefault();
              saveProduct.mutate(form);
            }}
          >
            <h2 className="font-display text-2xl">{form.id ? "Edit product" : "Add product"}</h2>
            <div className="space-y-2">
              <Label htmlFor="p-name">Name</Label>
              <Input
                id="p-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-desc">Description</Label>
              <Textarea
                id="p-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-price">Price (₹)</Label>
                <Input
                  id="p-price"
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-compare">MRP (₹)</Label>
                <Input
                  id="p-compare"
                  type="number"
                  value={form.compare_at_price}
                  onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })}
                />
              </div>
            </div>
            <ProductPhotosField
              value={form.images}
              onChange={(images) => setForm((f) => ({ ...f, images }))}
              onUploadingChange={setPhotosUploading}
            />
            <div className="grid grid-cols-2 gap-3">
              <ProductCategorySelect categories={categories} value={form.category_id} onChange={(category_id) => setForm({ ...form, category_id })} />
              <div className="space-y-2">
                <Label htmlFor="p-stock">Stock</Label>
                <Input
                  id="p-stock"
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-rating">Star rating (0–5)</Label>
                <Input
                  id="p-rating"
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">0 hides the stars.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-rating-count">Number of ratings</Label>
                <Input
                  id="p-rating-count"
                  type="number"
                  min={0}
                  value={form.rating_count}
                  onChange={(e) => setForm({ ...form, rating_count: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Visible in shop
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                />
                Bestseller
              </label>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saveProduct.isPending || photosUploading}>
                {form.id ? "Update product" : "Add product"}
              </Button>
              {form.id ? (
                <Button type="button" variant="outline" disabled={photosUploading} onClick={() => setForm(emptyForm)}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>

          <div className="space-y-3">
            {products.map((p) => (
              <div key={p.id} className="flex items-center gap-4 border border-border bg-card p-4">
                <img
                  src={productImages(p)[0] || "/images/p1.jpg"}
                  alt={p.name}
                  loading="lazy"
                  className="h-16 w-16 object-cover"
                />
                <div className="flex-1">
                  <p className="font-display text-lg">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(Number(p.price))} · stock {p.stock} · {productImages(p).length} photo
                    {productImages(p).length === 1 ? "" : "s"} ·{" "}
                    {Number(p.rating) > 0 ? `${Number(p.rating).toFixed(1)}★ · ` : ""}
                    {p.is_active ? "visible" : "hidden"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm({
                      id: p.id,
                      name: p.name,
                      slug: p.slug,
                      description: p.description,
                      price: String(p.price),
                      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : "",
                      images: productImages(p),
                      category_id: p.category_id ?? "",
                      stock: String(p.stock),
                      is_active: p.is_active,
                      is_featured: p.is_featured,
                      rating: String(p.rating ?? 0),
                      rating_count: String(p.rating_count ?? 0),
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteProduct.mutate(p.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        </div>)}

        {section === "orders" && (<div className="space-y-6">
          <OrdersManager orders={orders} />
        </div>)}
        {section === "after-sales" && (<div className="space-y-6"><AfterSalesManager /></div>)}
        {section === "payments" && (<div className="space-y-6"><PaymentEmailSettings /></div>)}
        {section === "whatsapp" && (<div className="space-y-6"><WhatsAppSettings /></div>)}
        {section === "coupons" && <CouponsManager />}
        {section === "festive" && <FestiveSettings />}
        {section === "store-settings" && <StoreSettings />}
        </div>
      </div>
    </div>
  );
}
