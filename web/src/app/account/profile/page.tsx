"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Bell,
  Boxes,
  BriefcaseBusiness,
  Download,
  LayoutDashboard,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  Star,
  Upload,
  UserRound,
  Users,
  WalletCards,
} from "lucide-react";

import { authClient, useSession } from "@/lib/auth-client";
import { uploadPublicImage } from "@/lib/products";

type Role = "buyer" | "seller" | "admin";

type ProfileUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: Role | string | null;
  isBlocked?: boolean | null;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  createdAt?: string | Date | null;
};

async function updateProfile(fields: Record<string, string | null>) {
  const result = await authClient.updateUser(
    fields as Parameters<typeof authClient.updateUser>[0]
  );
  return {
    error: result.error ? { message: result.error.message || "Request failed." } : null,
  };
}

const ROLE_NAV: Record<Role, Array<{ label: string; href: string; icon: typeof LayoutDashboard }>> = {
  buyer: [
    { label: "Buyer Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Purchases", href: "/account/orders", icon: ShoppingBag },
    { label: "Downloads", href: "/account/orders", icon: Download },
    { label: "My Reviews", href: "/account/orders", icon: Star },
    { label: "Order History", href: "/account/orders", icon: ReceiptText },
    { label: "Become a Seller", href: "/become-a-seller", icon: BriefcaseBusiness },
    { label: "Profile", href: "/account/profile", icon: UserRound },
  ],
  seller: [
    { label: "Seller Overview", href: "/seller", icon: LayoutDashboard },
    { label: "Products", href: "/seller/products", icon: PackageCheck },
    { label: "Orders", href: "/seller/orders", icon: Boxes },
    { label: "Earnings", href: "/seller/earnings", icon: WalletCards },
    { label: "Reviews", href: "/seller/reviews", icon: Star },
    { label: "Profile", href: "/account/profile", icon: UserRound },
  ],
  admin: [
    { label: "Admin Overview", href: "/admin", icon: LayoutDashboard },
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "Seller Applications", href: "/admin/seller-applications", icon: BriefcaseBusiness },
    { label: "Product Moderation", href: "/admin/products", icon: PackageCheck },
    { label: "Orders Management", href: "/admin/orders", icon: Boxes },
    { label: "Payments", href: "/admin/payments", icon: WalletCards },
    { label: "Profile", href: "/account/profile", icon: UserRound },
  ],
};

function initials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.trim() || "User";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function SharedProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draftOverrides, setDraftOverrides] = useState<{
    name?: string;
    phone?: string;
    location?: string;
    bio?: string;
  }>({});
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const user = session?.user as ProfileUser | undefined;
  const role: Role = user?.role === "seller" || user?.role === "admin" ? user.role : "buyer";

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  if (isPending) {
    return <main className="min-h-screen bg-[#f7f8fa]" />;
  }

  if (!user) {
    return null;
  }

  const draft = {
    name: draftOverrides.name ?? user.name ?? "",
    email: user.email ?? "",
    phone: draftOverrides.phone ?? user.phone ?? "",
    location: draftOverrides.location ?? user.location ?? "",
    bio: draftOverrides.bio ?? user.bio ?? "",
  };

  const memberSince = user.createdAt
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
        new Date(user.createdAt),
      )
    : "—";

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    const result = await updateProfile({
      name: draft.name,
      phone: draft.phone,
      location: draft.location,
      bio: draft.bio,
    });
    setSaving(false);
    if (result.error) {
      setNotice(result.error.message || "Could not save profile.");
      toast.error(result.error.message || "Could not save profile.");
    } else {
      setNotice("Profile changes saved.");
      toast.success("Profile changes saved.");
    }
  };

  const updateImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice("Please choose an image smaller than 2 MB.");
      toast.error("Please choose an image smaller than 2 MB.");
      return;
    }
    try {
      const { url } = await uploadPublicImage(file);
      const result = await updateProfile({ image: url });
      setNotice(result.error ? result.error.message : "Profile photo updated.");
      if (result.error) toast.error(result.error.message);
      else toast.success("Profile photo updated.");
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Could not update photo.";
      setNotice(message);
      toast.error(message);
    }
  };

  const removeImage = async () => {
    const result = await updateProfile({ image: null });
    if (result.error) {
      setNotice("Could not remove photo.");
      toast.error("Could not remove photo.");
    } else {
      setNotice("Profile photo removed.");
      toast.success("Profile photo removed.");
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    if (passwords.next !== passwords.confirm) {
      setNotice("New passwords do not match.");
      toast.error("New passwords do not match.");
      return;
    }
    if (passwords.next.length < 8) {
      setNotice("New password must be at least 8 characters.");
      toast.error("New password must be at least 8 characters.");
      return;
    }
    setSaving(true);
    const result = await authClient.changePassword({
      currentPassword: passwords.current,
      newPassword: passwords.next,
    });
    setSaving(false);
    if (result.error) {
      const message = result.error.message || "Could not change password.";
      setNotice(message);
      toast.error(message);
    } else {
      setPasswords({ current: "", next: "", confirm: "" });
      setNotice("Password changed.");
      toast.success("Password changed.");
    }
  };

  const nav = ROLE_NAV[role];

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-zinc-950">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-zinc-200 bg-white md:flex">
        <Link href="/" className="flex h-[72px] items-center gap-2 px-6">
          <span className="grid size-8 place-items-center rounded-xl bg-violet-600 text-xs font-bold text-white">P</span>
          <span className="text-lg font-semibold">PixelMart</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/account/profile";
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  active ? "bg-violet-50 font-medium text-violet-700" : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <Icon className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {role !== "buyer" ? (
          <div className="m-4 border-t border-zinc-100 pt-4">
            <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-600 hover:bg-zinc-100">
              <ShoppingBag className="size-[18px]" />
              Browse Marketplace
            </Link>
          </div>
        ) : null}
      </aside>

      <div className="md:pl-[250px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-zinc-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs font-medium text-violet-600">Account</p>
            <h1 className="text-lg font-semibold">Profile Settings</h1>
          </div>
          <div className="flex items-center gap-3">
            <button className="grid size-9 place-items-center rounded-full border border-zinc-200 text-zinc-600" aria-label="Notifications">
              <Bell className="size-4" />
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user.name || "User"}</p>
              <p className="text-xs text-zinc-500">{role}</p>
            </div>
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="size-9 rounded-full object-cover" />
            ) : (
              <span className="grid size-9 place-items-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
                {initials(user.name, user.email)}
              </span>
            )}
          </div>
        </header>

        <nav className="flex overflow-x-auto border-b border-zinc-200 bg-white px-3 md:hidden">
          {nav.map((item) => (
            <Link key={item.label} href={item.href} className={`whitespace-nowrap px-3 py-3 text-xs ${item.href === "/account/profile" ? "border-b-2 border-violet-600 text-violet-700" : "text-zinc-500"}`}>
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="mx-auto max-w-[1180px] p-5 sm:p-8">
          {notice ? (
            <div className="mb-4 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-800" role="status">
              {notice}
            </div>
          ) : null}
          <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="space-y-5">
              <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col items-center text-center">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt={user.name || "Profile"} className="size-20 rounded-full object-cover" />
                  ) : (
                    <span className="grid size-20 place-items-center rounded-full bg-zinc-200 text-xl font-semibold text-zinc-600">
                      {initials(user.name, user.email)}
                    </span>
                  )}
                  <h2 className="mt-3 font-semibold">{user.name || "User"}</h2>
                  <p className="text-sm text-zinc-500">{user.email}</p>
                  <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={updateImage} />
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-md bg-violet-600 px-3 py-2 text-xs font-semibold text-white">
                      <Upload className="mr-1 inline size-3" /> Upload Photo
                    </button>
                    {user.image ? (
                      <button type="button" onClick={removeImage} className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-3 text-[11px] text-zinc-400">JPG, PNG or WebP · Max 2 MB.</p>
                </div>
              </section>

              <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 font-semibold">Account Information</h2>
                <dl className="space-y-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Account Status</dt>
                    <dd className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {user.isBlocked ? "Blocked" : "Active"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Account Role</dt>
                    <dd className="text-right font-medium capitalize">{role}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Member Since</dt>
                    <dd className="text-right font-medium">{memberSince}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <div className="space-y-5">
              <form onSubmit={saveProfile} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="font-semibold">Personal Information</h2>
                <p className="mt-1 text-sm text-zinc-500">Update your public profile and contact details.</p>
                <div className="my-5 h-px bg-zinc-200" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium text-zinc-700">
                    Full Name
                    <input value={draft.name} onChange={(event) => setDraftOverrides((current) => ({ ...current, name: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                  </label>
                  <label className="text-xs font-medium text-zinc-700">
                    Email Address
                    <input value={draft.email} readOnly className="mt-2 h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-500" />
                  </label>
                  <label className="text-xs font-medium text-zinc-700">
                    Phone Number
                    <input value={draft.phone} onChange={(event) => setDraftOverrides((current) => ({ ...current, phone: event.target.value }))} placeholder="+1 (415) 555-0123" className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                  </label>
                  <label className="text-xs font-medium text-zinc-700">
                    Location
                    <input value={draft.location} onChange={(event) => setDraftOverrides((current) => ({ ...current, location: event.target.value }))} placeholder="City, country" className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                  </label>
                  <label className="text-xs font-medium text-zinc-700 sm:col-span-2">
                    Bio
                    <textarea value={draft.bio} onChange={(event) => setDraftOverrides((current) => ({ ...current, bio: event.target.value }))} rows={4} className="mt-2 w-full resize-y rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-violet-500" />
                  </label>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" onClick={() => setDraftOverrides({})} className="rounded-lg border border-zinc-200 px-4 py-2 text-xs font-semibold">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
                    Save Changes
                  </button>
                </div>
              </form>

              <form onSubmit={changePassword} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="font-semibold">Change Password</h2>
                <p className="mt-1 text-sm text-zinc-500">Use at least 8 characters with uppercase and lowercase letters.</p>
                <div className="my-5 h-px bg-zinc-200" />
                <label className="block text-xs font-medium text-zinc-700">
                  Current Password
                  <input type="password" value={passwords.current} onChange={(event) => setPasswords({ ...passwords, current: event.target.value })} className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                </label>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium text-zinc-700">
                    New Password
                    <input type="password" value={passwords.next} onChange={(event) => setPasswords({ ...passwords, next: event.target.value })} className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                  </label>
                  <label className="text-xs font-medium text-zinc-700">
                    Confirm New Password
                    <input type="password" value={passwords.confirm} onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })} className="mt-2 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:border-violet-500" />
                  </label>
                </div>
                <div className="mt-5 flex justify-end">
                  <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
