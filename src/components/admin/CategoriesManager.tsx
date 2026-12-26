import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { primaryCategories, useCategories, type CategoryRow } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const empty = { id: "", name: "", parent_id: "primary" };

export function CategoriesManager() {
  const { data: categories = [] } = useCategories();
  const qc = useQueryClient();
  const [form, setForm] = useState(empty);
  const parents = primaryCategories(categories);
  const hasChildren = categories.some((category) => category.parent_id === form.id);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };
  const save = useMutation({
    mutationFn: async () => {
      const name = form.name.trim();
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!name || !slug) throw new Error("Enter a category name");
      const parent_id = form.parent_id === "primary" ? null : form.parent_id;
      const { error } = form.id
        ? await supabase.from("categories").update({ name, parent_id }).eq("id", form.id)
        : await supabase.from("categories").insert({ name, slug, parent_id });
      if (error) throw error;
    },
    onSuccess: () => { setForm(empty); refresh(); toast.success("Category saved"); },
    onError: (error: Error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Category deleted"); },
    onError: () => toast.error("Delete or move its subcategories and products first"),
  });
  const renderRow = (category: CategoryRow, child = false) => (
    <div key={category.id} className={`flex items-center justify-between gap-3 border-b border-border p-4 last:border-b-0 ${child ? "pl-8" : ""}`}>
      <div className="min-w-0">
        <p className="break-words font-medium">{category.name}</p>
        <p className="text-xs text-muted-foreground">{child ? "Subcategory" : "Primary category"}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button type="button" size="sm" variant="outline" onClick={() => setForm({ id: category.id, name: category.name, parent_id: category.parent_id ?? "primary" })}>Edit</Button>
        <Button type="button" size="sm" variant="ghost" disabled={remove.isPending || categories.some((item) => item.parent_id === category.id)} onClick={() => { if (confirm(`Delete category "${category.name}"?`)) remove.mutate(category.id); }}>Delete</Button>
      </div>
    </div>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
        <h2 className="font-display text-2xl">{form.id ? "Edit category" : "Add category"}</h2>
        <div className="space-y-2">
          <Label htmlFor="category-parent">Primary category</Label>
          <Select value={form.parent_id} onValueChange={(parent_id) => setForm({ ...form, parent_id })} disabled={hasChildren}>
            <SelectTrigger id="category-parent" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="primary">New primary category</SelectItem>
              {parents.filter((category) => category.id !== form.id).map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-name">{form.parent_id === "primary" ? "Primary category name" : "Subcategory name"}</Label>
          <Input id="category-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={save.isPending}>{form.id ? "Update category" : "Add category"}</Button>
          {form.id ? <Button type="button" variant="outline" onClick={() => setForm(empty)}>Cancel</Button> : null}
        </div>
      </form>
      <div className="border border-border">
        {parents.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No categories yet.</p> : parents.map((parent) => (
          <div key={parent.id} className="border-b border-border last:border-b-0">
            {renderRow(parent)}
            {categories.filter((category) => category.parent_id === parent.id).map((category) => renderRow(category, true))}
          </div>
        ))}
      </div>
    </div>
  );
}