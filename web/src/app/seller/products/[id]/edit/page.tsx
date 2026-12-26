"use client";

import { use, useEffect, useState } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";

import { SellerShell } from "@/components/seller/seller-shell";
import { getSellerProduct, isValidImageUrl, saveSellerProduct } from "@/lib/products";

export default function EditSellerProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" />}>
      <EditSellerProduct params={params} />
    </Suspense>
  );
}

function EditSellerProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [form, setForm] = useState({ name: "", shortDescription: "", description: "", price: "", discountPrice: "", thumbnail: "", fileType: "", fileSize: "", tags: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imagePreviewBroken, setImagePreviewBroken] = useState(false);

  useEffect(() => {
    void getSellerProduct(id).then((product) => setForm({
      name: product.name || "",
      shortDescription: product.shortDescription || "",
      description: product.description || "",
      price: String((product.price || 0) / 100),
      discountPrice: product.discountPrice ? String(product.discountPrice / 100) : "",
      thumbnail: product.thumbnail || "",
      fileType: product.fileType || "",
      fileSize: String(product.fileSize || ""),
      tags: (product.tags || []).join(", "),
    })).catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load product")).finally(() => setLoading(false));
  }, [id]);

  const set = (key: keyof typeof form, value: string) => {
    if (key === "thumbnail") setImagePreviewBroken(false);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const price = Number(form.price);
      if (!form.price.trim() || !Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid price in USD.");
      }
      const priceCents = Math.round(price * 100);

      let discountPriceCents: number | undefined;
      if (form.discountPrice.trim()) {
        const discountPrice = Number(form.discountPrice);
        if (!Number.isFinite(discountPrice) || discountPrice < 0) {
          throw new Error("Enter a valid discount price in USD.");
        }
        discountPriceCents = Math.round(discountPrice * 100);
        if (discountPriceCents >= priceCents) {
          throw new Error("Discount price must be lower than price.");
        }
      }

      let fileSize: number | undefined;
      if (form.fileSize.trim()) {
        fileSize = Number(form.fileSize);
        if (!Number.isInteger(fileSize) || fileSize <= 0) {
          throw new Error("File size must be a whole number of bytes greater than 0.");
        }
      }

      const tags = form.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
      if (tags.length > 12 || tags.some((tag) => tag.length > 30)) {
        throw new Error("Use at most 12 tags, each 30 characters or fewer.");
      }

      await saveSellerProduct({
        name: form.name.trim(),
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        thumbnail: form.thumbnail.trim(),
        fileType: form.fileType.trim(),
        ...(fileSize !== undefined ? { fileSize } : {}),
        price: priceCents,
        ...(discountPriceCents !== undefined ? { discountPrice: discountPriceCents } : {}),
        tags,
      }, id);
      setNotice("Product changes saved.");
      toast.success("Product changes saved.");
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Could not save changes";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerShell title="Edit Product">
      <main className="mx-auto max-w-[980px] p-5 sm:p-8">
        {loading ? <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin" /></div> : (
          <>
            {error ? <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
            {notice ? <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p> : null}
            <form onSubmit={submit} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold">Product Information</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {([
                  ["name", "Product Title", "text"],
                  ["shortDescription", "Short Description", "text"],
                  ["price", "Price (USD)", "number"],
                  ["discountPrice", "Discount Price (USD)", "number"],
                  ["thumbnail", "Thumbnail URL", "url"],
                  ["fileType", "File Type", "text"],
                  ["fileSize", "File Size (bytes)", "number"],
                  ["tags", "Tags (comma-separated)", "text"],
                ] as const).map(([key, label, type]) => (
                  <label key={key} className={`text-xs font-medium text-zinc-700 ${key === "name" || key === "shortDescription" || key === "thumbnail" ? "sm:col-span-2" : ""}`}>
                    {label}<input type={type} value={form[key]} onChange={(event) => set(key, event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm" />
                  </label>
                ))}
                {isValidImageUrl(form.thumbnail) && !imagePreviewBroken ? (
                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-zinc-700">Thumbnail Preview</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.thumbnail}
                      alt="Current product preview"
                      onError={() => setImagePreviewBroken(true)}
                      className="mt-2 aspect-[4/3] w-full max-w-[260px] rounded-lg border border-zinc-200 bg-zinc-50 object-cover"
                    />
                  </div>
                ) : form.thumbnail ? (
                  <p className="text-xs text-red-600 sm:col-span-2">Preview could not be loaded. Check the thumbnail URL.</p>
                ) : null}
                <label className="text-xs font-medium text-zinc-700 sm:col-span-2">Description<textarea rows={5} value={form.description} onChange={(event) => set("description", event.target.value)} className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm" /></label>
              </div>
              <div className="mt-5 flex justify-end gap-2"><Link href="/seller/products" className="rounded-lg border border-zinc-200 px-4 py-2 text-sm">Cancel</Link><button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : "Save Changes"}</button></div>
            </form>
          </>
        )}
      </main>
    </SellerShell>
  );
}
