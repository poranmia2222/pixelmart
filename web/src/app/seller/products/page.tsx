"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { toast } from "react-toastify";

import { SellerShell } from "@/components/seller/seller-shell";
import { archiveSellerProduct, getSellerProducts, type Product } from "@/lib/products";

export default function SellerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    void getSellerProducts(1, 50)
      .then((result) => {
        setProducts(result.items);
        setError("");
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load products"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const filtered = useMemo(() => products.filter((product) =>
    (status === "all" || product.status === status) &&
    (!query.trim() || `${product.name} ${product.slug}`.toLowerCase().includes(query.trim().toLowerCase())),
  ), [products, query, status]);

  const archive = async (product: Product) => {
    if (!confirm(`Archive "${product.name}"?`)) return;
    try {
      await archiveSellerProduct(product._id);
      toast.success("Product deleted successfully.");
      load();
    } catch (archiveError) {
      const message =
        archiveError instanceof Error ? archiveError.message : "Could not archive product";
      setError(message);
      toast.error(message);
    }
  };

  return (
    <SellerShell title="My Products">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." className="h-10 w-full rounded-lg border border-zinc-200 pl-9 pr-3 text-sm" />
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-zinc-200 px-3 text-sm">
            <option value="all">All Statuses</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="draft">Draft</option><option value="rejected">Rejected</option>
          </select>
          <Link href="/seller/products/add" className="grid h-10 place-items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white"><Plus className="mr-2 size-4" />Add Product</Link>
        </div>
        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        <section className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          {loading ? <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading products...</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500"><tr><th className="px-5 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Sales</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
                <tbody>
                  {filtered.map((product) => (
                    <tr key={product._id} className="border-t border-zinc-100">
                      <td className="px-5 py-4"><div className="flex items-center gap-3">{product.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.thumbnail} alt="" className="size-11 rounded-md object-cover" />
                      ) : <span className="grid size-11 place-items-center rounded-md bg-indigo-50 text-indigo-600">P</span>}<div><p className="font-medium">{product.name}</p><p className="text-xs text-zinc-500">{product.tags?.join(" · ") || product.slug}</p></div></div></td>
                      <td className="px-3 py-4 text-zinc-600">{product.categoryId || "Digital Asset"}</td>
                      <td className="px-3 py-4 font-medium">{(product.price / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}</td>
                      <td className="px-3 py-4">{product.totalSales ?? 0}</td>
                      <td className="px-3 py-4"><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold capitalize">{product.status || "draft"}</span></td>
                      <td className="px-5 py-4 text-right"><Link href={`/seller/products/${product._id}/edit`} className="mr-3 text-xs font-semibold text-indigo-600">Edit</Link><button onClick={() => void archive(product)} className="text-xs font-semibold text-red-600">Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 ? <p className="py-16 text-center text-sm text-zinc-500">No products found.</p> : null}
            </div>
          )}
        </section>
      </main>
    </SellerShell>
  );
}
