import Link from "next/link";

const FOOTER_COLUMNS = [
  {
    title: "Marketplace",
    links: [
      { label: "Explore All", href: "/explore" },
      { label: "UI Kits & Design Systems", href: "/explore?category=UI%20Kit" },
      { label: "Website Templates", href: "/explore?category=Website%20Template" },
      { label: "Source Code Starters", href: "/explore?category=Source%20Code" },
    ],
  },
  {
    title: "Creators & Accounts",
    links: [
      { label: "Become a Seller", href: "/become-a-seller" },
      { label: "Buyer Dashboard", href: "/dashboard" },
      { label: "Seller Studio", href: "/dashboard" },
      { label: "Admin Console", href: "/dashboard" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Standard & Commercial Licenses", href: "/#why" },
      { label: "Refund Policy", href: "/#why" },
      { label: "Review Guidelines", href: "/#why" },
      { label: "Sign In / Register", href: "/login" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-black">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link
              href="/"
              className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              PixelMart
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-zinc-500 dark:text-zinc-400">
              Curated digital marketplace for UI kits, templates, source code,
              and editorial graphics.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
          <p>© 2026 PixelMart Inc. All rights reserved.</p>
          <p>Currency: USD ($)</p>
        </div>
      </div>
    </footer>
  );
}
