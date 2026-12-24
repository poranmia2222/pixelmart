import Image from "next/image";
import Link from "next/link";
import { Sparkles, Star } from "lucide-react";

import { formatPrice, getRecommendations, isValidImageUrl } from "@/lib/products";

export async function RelatedProducts({ productId }: { productId: string }) {
  let recommendations: Awaited<ReturnType<typeof getRecommendations>> = [];
  try {
    recommendations = await getRecommendations({ productId, limit: 4 });
  } catch {
    recommendations = [];
  }

  if (recommendations.length === 0) return null;

  return (
    <section className="mt-16 border-t border-zinc-200 pt-10 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="size-4 text-indigo-500" />
        <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Recommended for you
        </h2>
      </div>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        Curated from product metadata and catalog activity.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {recommendations.map((item) => (
          <Link
            key={item._id}
            href={`/products/${item.slug}`}
            className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="relative aspect-[4/3] bg-zinc-100 dark:bg-zinc-900">
              {isValidImageUrl(item.thumbnail) ? (
                <Image
                  src={item.thumbnail}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  unoptimized
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <Image
                  src="/product-preview-placeholder.svg"
                  alt={`${item.name} preview unavailable`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              )}
            </div>
            <div className="p-4">
              <p className="line-clamp-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {item.name}
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                  {formatPrice(item.discountPrice ?? item.price)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                  <Star className="size-3 fill-amber-400 text-amber-400" />
                  {Number(item.averageRating ?? 0) > 0
                    ? Number(item.averageRating).toFixed(1)
                    : "New"}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
