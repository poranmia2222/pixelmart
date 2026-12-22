"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";

import { BuyerShell } from "@/components/buyer/buyer-shell";
import {
  getDownloadFile,
  getDownloadGrant,
  getMyOrders,
  MAX_ORDERS_PAGE_LIMIT,
  type DownloadGrant,
} from "@/lib/orders";

type DownloadItem = DownloadGrant & { thumbnail?: string };

export default function BuyerDownloadsPage() {
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const orders = await getMyOrders(1, MAX_ORDERS_PAGE_LIMIT);
        const eligible = orders.items.filter((order) => ["paid", "partially_refunded"].includes(order.paymentStatus));
        const grants = await Promise.allSettled(eligible.map((order) => getDownloadGrant(order._id)));
        const failed = grants.filter((grant) => grant.status === "rejected");
        if (active) {
          setItems(
            grants.flatMap((grant, index) =>
              grant.status === "fulfilled"
                ? [{ ...grant.value, thumbnail: eligible[index].items[0]?.thumbnail }]
                : [],
            ),
          );
          setError(
            failed.length > 0
              ? `${failed.length} download${failed.length > 1 ? "s" : ""} could not be prepared. Check that private file storage is configured.`
              : "",
          );
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load downloads");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleDownload = async (item: DownloadItem) => {
    setDownloading(item.orderId);
    setError("");
    try {
      // Grants expire after 5 minutes; request a fresh one at click time.
      const freshGrant = await getDownloadGrant(item.orderId);
      const file = await getDownloadFile(freshGrant.downloadUrl);
      window.location.assign(file.url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Could not prepare download");
    } finally {
      setDownloading("");
    }
  };

  return (
    <BuyerShell title="Downloads">
      <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
        <div className="mb-5">
          <h2 className="text-xl font-semibold">Ready for Download</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Lifetime access to your purchased digital files. Download links are generated on demand and expire after 5 minutes.
          </p>
        </div>
        {error ? <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-zinc-500"><Loader2 className="mr-2 size-4 animate-spin" />Loading downloads...</div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white py-16 text-center text-sm text-zinc-500">No downloadable purchases are currently available.</div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <article key={item.orderId} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex gap-3">
                  {item.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.thumbnail} alt="" className="size-14 rounded-md object-cover" />
                  ) : (
                    <span className="grid size-14 place-items-center rounded-md bg-indigo-50 font-semibold text-indigo-600">D</span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{item.fileName}</p>
                    <p className="mt-1 text-xs text-zinc-500">Order #{item.orderNumber}</p>
                  </div>
                </div>
                <p className="mt-4 rounded-md bg-zinc-50 px-3 py-2 text-[11px] text-zinc-500">
                  {item.fileType || "Digital file"} · {(item.fileSize / 1024 / 1024).toFixed(1)} MB
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => void handleDownload(item)}
                    disabled={downloading === item.orderId}
                    className="flex h-9 flex-1 items-center justify-center gap-2 rounded-md bg-indigo-600 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {downloading === item.orderId ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                    Download {item.fileType || "File"}
                  </button>
                  <a href={`/account/orders/${item.orderId}`} className="grid size-9 place-items-center rounded-md border border-zinc-200" aria-label="View order">
                    <ExternalLink className="size-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </BuyerShell>
  );
}
