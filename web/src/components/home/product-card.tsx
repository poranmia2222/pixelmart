"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Star } from "lucide-react";

import {
  categoryLabel,
  formatPrice,
  isValidImageUrl,
  productMeta,
  type Product,
} from "@/lib/products";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const reduceMotion = useReducedMotion();
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const validThumbnail = isValidImageUrl(product.thumbnail) ? product.thumbnail : null;

  const hasRating = Number(product.averageRating ?? 0) > 0;
  const rating = hasRating ? Number(product.averageRating).toFixed(1) : "New";
  const sales = Number(product.totalSales ?? 0) > 0 ? `(${product.totalSales})` : "";

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-zinc-300 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        {validThumbnail && failedThumbnail !== validThumbnail ? (
          <Image
            src={validThumbnail}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            unoptimized
            className="object-cover transition duration-500 group-hover:scale-105"
            onError={() => setFailedThumbnail(validThumbnail)}
          />
        ) : (
          <Image
            src="/product-preview-placeholder.svg"
            alt={`${product.name} preview unavailable`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-sm backdrop-blur dark:bg-zinc-900/90 dark:text-zinc-100">
          {categoryLabel(product)}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          <Star className="size-3 fill-amber-400 text-amber-400" />
          {rating}
          {sales}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-semibold leading-snug tracking-tight text-zinc-950 dark:text-zinc-50">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
          {product.shortDescription ?? product.description ?? productMeta(product)}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {formatPrice(product.discountPrice ?? product.price)}
            </span>
            {product.discountPrice ? (
              <span className="text-sm text-zinc-400 line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-950 hover:bg-zinc-950 hover:text-white dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-100 dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
          >
            View
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
