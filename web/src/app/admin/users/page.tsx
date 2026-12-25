"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type AdminUser = {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  role?: "buyer" | "seller" | "admin";
  isBlocked?: boolean;
  createdAt?: string;
};

type UserMeta = { page: number; limit: number; total: number; totalPages: number };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<UserMeta | null>(null);
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [blocked, setBlocked] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (role) params.set("role", role);
    if (blocked) params.set("isBlocked", blocked);
    if (q) params.set("q", q);

    try {
      const response = await fetch(`${apiUrl}/api/v1/users?${params.toString()}`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json()) as {
        success?: boolean;
        data?: AdminUser[];
        meta?: UserMeta;
        message?: string;
      };
      if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
        throw new Error(payload.message || "Could not load users");
      }
      setUsers(payload.data);
      setMeta(payload.meta ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load users");
    } finally {
      setIsLoading(false);
    }
  }, [page, role, blocked, q]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const setBlockState = async (user: AdminUser, nextBlocked: boolean) => {
    const id = user.id ?? user._id;
    if (!id) return;
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/v1/users/${id}/${nextBlocked ? "block" : "unblock"}`, {
        method: "PATCH",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json()) as { success?: boolean; message?: string };
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Could not update user status");
      }
      const message = `${user.name || user.email || "User"} ${nextBlocked ? "blocked" : "unblocked"}.`;
      setNotice(message);
      toast.success(message);
      await load();
    } catch (updateError) {
      const message = updateError instanceof Error ? updateError.message : "Could not update user status";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">User Management</h1>
      <p className="mt-1 text-sm text-zinc-500">Review accounts and block or unblock access.</p>

      <form onSubmit={handleSearch} className="mt-6 flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1 text-xs font-medium text-zinc-600">
          Search by name or email
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="user@example.com"
            className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-zinc-950 dark:border-zinc-800 dark:bg-zinc-950"
          />
        </label>
        <label className="text-xs font-medium text-zinc-600">
          Role
          <select
            value={role}
            onChange={(event) => {
              setRole(event.target.value);
              setPage(1);
            }}
            className="mt-1.5 h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="">All roles</option>
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <label className="text-xs font-medium text-zinc-600">
          Status
          <select
            value={blocked}
            onChange={(event) => {
              setBlocked(event.target.value);
              setPage(1);
            }}
            className="mt-1.5 h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="">All statuses</option>
            <option value="false">Active</option>
            <option value="true">Blocked</option>
          </select>
        </label>
        <Button type="submit" size="sm">Search</Button>
      </form>

      {error ? <Alert variant="destructive" className="mt-5"><AlertDescription>{error}</AlertDescription></Alert> : null}
      {notice ? <Alert className="mt-5"><AlertDescription>{notice}</AlertDescription></Alert> : null}

      {isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="size-4 animate-spin" /> Loading users...
        </div>
      ) : users.length === 0 ? (
        <Card className="mt-6"><CardContent className="py-12 text-center text-sm text-zinc-500">No users found.</CardContent></Card>
      ) : (
        <Card className="mt-6">
          <CardContent className="divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
            {users.map((user) => {
              const id = user.id ?? user._id ?? "";
              const isAdmin = user.role === "admin";
              return (
                <div key={id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{user.name || "Unnamed user"}</p>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {user.role || "buyer"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          user.isBlocked
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {user.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm text-zinc-500">{user.email}</p>
                  </div>
                  {!isAdmin ? (
                    <Button
                      size="sm"
                      variant={user.isBlocked ? "default" : "outline"}
                      className={user.isBlocked ? "" : "text-red-600"}
                      disabled={busyId === id}
                      onClick={() => void setBlockState(user, !user.isBlocked)}
                    >
                      {busyId === id ? "Updating..." : user.isBlocked ? "Unblock" : "Block"}
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-5 flex items-center justify-between text-sm text-zinc-500">
          <span>Page {meta.page} of {meta.totalPages} ({meta.total} users)</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= meta.totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
