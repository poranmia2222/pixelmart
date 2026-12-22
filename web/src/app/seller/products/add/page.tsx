"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileArchive,
  ImagePlus,
  Info,
  Loader2,
  UploadCloud,
} from "lucide-react";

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
      <main className="mx-auto max-w-[980px] px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <Link href="/seller/products" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900">
              <ArrowLeft className="size-4" /> Back to Products
            </Link>
            <p className="mt-3 text-sm text-zinc-500">Create a listing and submit it for marketplace review.</p>
          </div>
        </div>
        {error ? (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}
        {notice ? (
          <div role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="size-4" /> {notice}
          </div>
        ) : null}
        <form onSubmit={submit} className="space-y-5">
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)] sm:p-6">
            <div>
              <h3 className="font-semibold text-zinc-950">Product Information</h3>
              <p className="mt-1 text-xs text-zinc-500">Describe the asset buyers will see in the marketplace.</p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Product Title" hint="2–150 characters" className="sm:col-span-2">
                <input required minLength={2} maxLength={150} value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="e.g. Nova SaaS Dashboard UI Kit" className="input" />
              </Field>
              <Field label="Short Description" hint="Shown in marketplace summaries" className="sm:col-span-2">
                <input required minLength={3} maxLength={300} value={form.shortDescription} onChange={(event) => set("shortDescription", event.target.value)} placeholder="A concise summary of what is included" className="input" />
              </Field>
              <Field label="Description" hint="Minimum 10 characters" className="sm:col-span-2">
                <textarea required minLength={10} maxLength={5000} rows={5} value={form.description} onChange={(event) => set("description", event.target.value)} placeholder="Describe included files, use cases, compatibility and key features..." className="input resize-y" />
              </Field>
              <Field label="Category">
                <select required value={form.categoryId} onChange={(event) => set("categoryId", event.target.value)} className="input">
                  {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
                </select>
              </Field>
              <Field label="Tags" hint="Comma separated">
                <input value={form.tags} onChange={(event) => set("tags", event.target.value)} placeholder="Figma, React, Dashboard" className="input" />
              </Field>
              <Field label="Price (USD)" hint="Base selling price">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">$</span>
                  <input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => set("price", event.target.value)} placeholder="79.00" className="input pl-7" />
                </div>
              </Field>
              <Field label="Discount Price (USD)" hint="Optional; must be lower than price">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">$</span>
                  <input type="number" min="0" step="0.01" value={form.discountPrice} onChange={(event) => set("discountPrice", event.target.value)} placeholder="0.00" className="input pl-7" />
                </div>
              </Field>
            </div>
          </section>
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)] sm:p-6">
            <div>
              <h3 className="font-semibold text-zinc-950">Preview & Digital Asset</h3>
              <p className="mt-1 text-xs text-zinc-500">Connect assets already hosted in your approved public/private storage.</p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-5 text-center">
                <ImagePlus className="mx-auto size-6 text-violet-600" />
                <p className="mt-3 text-sm font-medium text-zinc-900">Preview Image</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">PNG or JPG · 1600×1200 recommended</p>
              </div>
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-5 text-center">
                <FileArchive className="mx-auto size-6 text-emerald-600" />
                <p className="mt-3 text-sm font-medium text-zinc-900">Digital Product File</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">ZIP, PDF, FIG or other asset · up to 2 GB</p>
              </div>
            </div>
            <div className="mt-4 flex gap-2 rounded-lg bg-sky-50 px-3 py-2.5 text-xs leading-5 text-sky-800">
              <Info className="mt-0.5 size-4 shrink-0" />
              <p>File uploading is not connected yet. Add a public thumbnail URL and the exact private-storage key for a file already uploaded to the configured storage.</p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Thumbnail URL" hint="Public HTTPS image URL" className="sm:col-span-2">
                <input required type="url" value={form.thumbnail} onChange={(event) => set("thumbnail", event.target.value)} placeholder="https://..." className="input" />
              </Field>
              <Field label="Digital File Storage Key" hint="Exact object key in private storage" className="sm:col-span-2">
                <input required value={form.fileStorageKey} onChange={(event) => set("fileStorageKey", event.target.value)} placeholder="products/my-product.zip" className="input" />
              </Field>
              <Field label="File Type">
                <input required value={form.fileType} onChange={(event) => set("fileType", event.target.value)} placeholder="ZIP, PDF, FIG" className="input" />
              </Field>
              <Field label="File Size" hint="Bytes">
                <input required type="number" min="1" value={form.fileSize} onChange={(event) => set("fileSize", event.target.value)} placeholder="148000000" className="input" />
              </Field>
            </div>
          </section>
          <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-[#f7f8fa]/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
            <div className="mx-auto flex max-w-[980px] justify-end gap-3">
              <Link href="/seller/products" className="grid h-10 place-items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Cancel</Link>
              <button disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
                {saving ? "Submitting..." : "Publish Product"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </SellerShell>
  );
}

function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block text-xs font-medium text-zinc-700 ${className}`}>
      <span className="flex items-baseline justify-between gap-3">
        <span>{label}</span>
        {hint ? <span className="text-[10px] font-normal text-zinc-400">{hint}</span> : null}
      </span>
      <div className="mt-2 [&_.input]:h-10 [&_.input]:w-full [&_.input]:rounded-lg [&_.input]:border [&_.input]:border-zinc-200 [&_.input]:bg-white [&_.input]:px-3 [&_.input]:text-sm [&_.input]:text-zinc-900 [&_.input]:outline-none [&_.input]:transition [&_.input]:placeholder:text-zinc-400 [&_.input]:focus:border-violet-500 [&_.input]:focus:ring-2 [&_.input]:focus:ring-violet-100 [&_textarea.input]:h-auto [&_textarea.input]:min-h-28 [&_textarea.input]:py-2.5">
        {children}
      </div>
    </label>
  );
}
