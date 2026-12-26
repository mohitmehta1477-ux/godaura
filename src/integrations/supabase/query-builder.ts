// Small query builder with the same chainable shape the shop already uses
// (from().select().eq()...). It only describes a query; an executor runs it
// against MySQL on the server with permission checks.

export type Filter = { col: string; op: string; val: unknown };
export type QueryDesc = {
  table: string;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  columns?: string;
  returning?: boolean;
  values?: Record<string, unknown> | Record<string, unknown>[];
  filters: Filter[];
  order: { col: string; ascending: boolean }[];
  limit?: number;
  offset?: number;
  single?: "single" | "maybe";
  count?: boolean;
  head?: boolean;
  onConflict?: string;
};
export type DbError = { message: string; code?: string };
export type DbResult<T = any> = { data: T; error: DbError | null; count?: number | null };
export type Executor = (desc: QueryDesc) => Promise<DbResult>;

export class QueryBuilder<T = any> implements PromiseLike<DbResult<T>> {
  private d: QueryDesc;
  constructor(table: string, private exec: Executor) {
    this.d = { table, action: "select", filters: [], order: [] };
  }
  select(columns = "*", opts?: { count?: string; head?: boolean }) {
    if (this.d.action === "select") this.d.columns = columns;
    else {
      this.d.returning = true;
      this.d.columns = columns;
    }
    if (opts?.count) this.d.count = true;
    if (opts?.head) this.d.head = true;
    return this;
  }
  insert(values: any) {
    this.d.action = "insert";
    this.d.values = values;
    return this;
  }
  upsert(values: any, opts?: { onConflict?: string }) {
    this.d.action = "upsert";
    this.d.values = values;
    this.d.onConflict = opts?.onConflict;
    return this;
  }
  update(values: any) {
    this.d.action = "update";
    this.d.values = values;
    return this;
  }
  delete() {
    this.d.action = "delete";
    return this;
  }
  private f(col: string, op: string, val: unknown) {
    this.d.filters.push({ col, op, val });
    return this;
  }
  eq(c: string, v: unknown) { return this.f(c, "eq", v); }
  neq(c: string, v: unknown) { return this.f(c, "neq", v); }
  gt(c: string, v: unknown) { return this.f(c, "gt", v); }
  gte(c: string, v: unknown) { return this.f(c, "gte", v); }
  lt(c: string, v: unknown) { return this.f(c, "lt", v); }
  lte(c: string, v: unknown) { return this.f(c, "lte", v); }
  like(c: string, v: unknown) { return this.f(c, "like", v); }
  ilike(c: string, v: unknown) { return this.f(c, "like", v); }
  is(c: string, v: unknown) { return this.f(c, "is", v); }
  in(c: string, v: unknown[]) { return this.f(c, "in", v); }
  match(obj: Record<string, unknown>) {
    for (const [k, v] of Object.entries(obj)) this.f(k, "eq", v);
    return this;
  }
  not(c: string, op: string, v: unknown) {
    if (op === "in") {
      const list = typeof v === "string" ? v.replace(/^\(|\)$/g, "").split(",").map((s) => s.trim()) : v;
      return this.f(c, "notin", list);
    }
    if (op === "is") return this.f(c, "isnot", v);
    return this.f(c, "neq", v);
  }
  filter(c: string, op: string, v: unknown) {
    if (op === "in" && typeof v === "string") return this.f(c, "in", v.replace(/^\(|\)$/g, "").split(",").map((s) => s.trim()));
    return this.f(c, op, v);
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.d.order.push({ col, ascending: opts?.ascending !== false });
    return this;
  }
  limit(n: number) {
    this.d.limit = n;
    return this;
  }
  range(from: number, to: number) {
    this.d.offset = from;
    this.d.limit = to - from + 1;
    return this;
  }
  single() {
    this.d.single = "single";
    return this as unknown as QueryBuilder<any>;
  }
  maybeSingle() {
    this.d.single = "maybe";
    return this as unknown as QueryBuilder<any>;
  }
  then<A = DbResult<T>, B = never>(
    ok?: ((v: DbResult<T>) => A | PromiseLike<A>) | null,
    bad?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return this.exec(this.d).then(ok as any, bad as any);
  }
}
