import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { primaryCategories, primaryCategoryId, type CategoryRow } from "@/lib/categories";

export function ProductCategorySelect({ categories, value, onChange }: { categories: CategoryRow[]; value: string; onChange: (value: string) => void }) {
  const parentId = primaryCategoryId(categories, value);
  const children = categories.filter((category) => category.parent_id === parentId);
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="p-cat">Primary category</Label>
        <Select value={parentId || "none"} onValueChange={(id) => onChange(id === "none" ? "" : id)}>
          <SelectTrigger id="p-cat"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="none">None</SelectItem>{primaryCategories(categories).map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {children.length > 0 ? <div className="space-y-2">
        <Label htmlFor="p-subcat">Subcategory</Label>
        <Select value={value === parentId ? "none" : value} onValueChange={(id) => onChange(id === "none" ? parentId : id)}>
          <SelectTrigger id="p-subcat"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="none">None</SelectItem>{children.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
        </Select>
      </div> : null}
    </div>
  );
}