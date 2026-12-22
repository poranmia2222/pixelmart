"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SellerShell } from "@/components/seller/seller-shell";
import { getCategories, saveSellerProduct, type CategoryOption } from "@/lib/products";

export default function AddSellerProductPage() {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "", shortDescription: "", description: "", categoryId: "", price: "", discountPrice: "",
    thumbnail: "", fileStorageKey: "", fileType: "", fileSize: "", tags: "",
  });

  useEffect(() => {
    void getCategories().then((items) => {
      setCategories(items);
      if (items[0]) setForm((current) => ({ ...current, categoryId: items[0]._id }));
    }).catch(() => setError("Could not load categories"));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      await saveSellerProduct({
        categoryId: form.categoryId,
        name: form.name,
        shortDescription: form.shortDescription,
        description: form.description,
        thumbnail: form.thumbnail,
        previewImages: [],
        fileStorageKey: form.fileStorageKey,
        fileType: form.fileType,
        fileSize: Number(form.fileSize),
        price: Math.round(Number(form.price) * 100),
        ...(form.discountPrice ? { discountPrice: Math.round(Number(form.discountPrice) * 100) } : {}),
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      setNotice("Product submitted for review.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save product");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <SellerShell title="Add New Product">
      <main className="mx-auto max-w-[980px] p-5 sm:p-8">
        <div className="mb-4 flex justify-end"><Link href="/seller/products" className="text-sm text-zinc-500">Back to Products</Link></div>
        {error ? <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        {notice ? <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p> : null}
        <form onSubmit={submit} className="space-y-5">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold">Product Information</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Product Title" className="sm:col-span-2"><input required value={form.name} onChange={(event) => set("name", event.target.value)} className="input" /></Field>
              <Field label="Short Description" className="sm:col-span-2"><input required value={form.shortDescription} onChange={(event) => set("shortDescription", event.target.value)} className="input" /></Field>
              <Field label="Description" className="sm:col-span-2"><textarea required rows={5} value={form.description} onChange={(event) => set("description", event.target.value)} className="input" /></Field>
              <Field label="Category"><select required value={form.categoryId} onChange={(event) => set("categoryId", event.target.value)} className="input">{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></Field>
              <Field label="Price (USD)"><input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => set("price", event.target.value)} className="input" /></Field>
              <Field label="Discount Price (USD)"><input type="number" min="0" step="0.01" value={form.discountPrice} onChange={(event) => set("discountPrice", event.target.value)} className="input" /></Field>
              <Field label="Tags (comma-separated)"><input value={form.tags} onChange={(event) => set("tags", event.target.value)} className="input" /></Field>
            </div>
          </section>
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold">Preview & Digital Asset</h2>
            <p className="mt-1 text-xs text-zinc-500">The API requires public URLs and a server storage key.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Thumbnail URL" className="sm:col-span-2"><input required type="url" value={form.thumbnail} onChange={(event) => set("thumbnail", event.target.value)} className="input" /></Field>
              <Field label="Digital File Storage Key" className="sm:col-span-2"><input required value={form.fileStorageKey} onChange={(event) => set("fileStorageKey", event.target.value)} className="input" /></Field>
              <Field label="File Type"><input required value={form.fileType} onChange={(event) => set("fileType", event.target.value)} placeholder="ZIP, PDF, FIG" className="input" /></Field>
              <Field label="File Size (bytes)"><input required type="number" min="1" value={form.fileSize} onChange={(event) => set("fileSize", event.target.value)} className="input" /></Field>
            </div>
          </section>
          <div className="flex justify-end gap-2">
            <Link href="/seller/products" className="rounded-lg border border-zinc-200 px-4 py-2 text-sm">Cancel</Link>
            <button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? <Loader2 className="size-4 animate-spin" /> : "Publish Product"}</button>
          </div>
        </form>
      </main>
    </SellerShell>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`text-xs font-medium text-zinc-700 ${className}`}>{label}<div className="mt-2 [&_.input]:h-10 [&_.input]:w-full [&_.input]:rounded-lg [&_.input]:border [&_.input]:border-zinc-200 [&_.input]:px-3 [&_.input]:text-sm [&_.input]:outline-none [&_.input]:focus:border-indigo-500 [&_textarea.input]:h-auto [&_textarea.input]:py-2">{children}</div></label>;
}
