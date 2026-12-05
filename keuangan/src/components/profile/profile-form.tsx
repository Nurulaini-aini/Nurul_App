"use client";

import * as React from "react";
import { LogOut, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveProfileProfile } from "@/app/actions/profile";
import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  fullName: string;
  avatarUrl: string | null;
};

export function ProfileForm({ fullName: initialName, avatarUrl: initialAvatar }: Props) {
  const [fullName, setFullName] = React.useState(initialName);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(initialAvatar);
  const [error, setError] = React.useState<string | null>(null);
  const [ok, setOk] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    setSaving(true);
    const res = await saveProfileProfile({ full_name: fullName });
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setOk(res.message ?? "Tersimpan");
  };

  const handleFile = async (file: File) => {
    setError(null);
    setOk(null);
    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran foto maksimal 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(url);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Gagal membaca gambar"));
        };
        image.src = url;
      });

      const max = 512;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas tidak tersedia");
      ctx.drawImage(img, 0, 0, w, h);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (!blob) throw new Error("Gagal memproses gambar");

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Sesi berakhir. Silakan masuk lagi.");
        setUploading(false);
        return;
      }
      const path = `${user.id}/avatar.jpg`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, blob, {
        upsert: true,
        contentType: "image/jpeg",
      });
      if (upErr) {
        setError(upErr.message || "Gagal mengunggah foto.");
        setUploading(false);
        return;
      }
      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
      const urlWithV = `${pub.publicUrl}?v=${Date.now()}`;
      const res = await saveProfileProfile({ avatar_url: urlWithV });
      if (res.error) {
        setError(res.error);
        setUploading(false);
        return;
      }
      setAvatarUrl(urlWithV);
      setOk("Foto profil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  };

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "U";

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt="Foto profil"
              className="size-24 rounded-full object-cover ring-4 ring-pink-200"
            />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-full bg-pink-200 text-2xl font-bold text-pink-text ring-4 ring-pink-100">
              {initials}
            </div>
          )}
        </div>
        <label className="cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />
          <span className="inline-flex items-center gap-2 rounded-full bg-pink-500 px-4 py-2 text-sm font-medium text-white hover:bg-pink-500/90">
            {uploading ? <Loader2 className="size-4 animate-spin" /> : null}
            Ubah foto
          </span>
        </label>
      </div>

      <form onSubmit={handleSave} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="full_name">Nama lengkap</Label>
          <Input
            id="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nama Anda"
          />
        </div>
        {error && <p className="text-sm text-expense">{error}</p>}
        {ok && <p className="text-sm text-income">{ok}</p>}
        <Button type="submit" className="w-full" disabled={saving || uploading}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          Simpan
        </Button>
      </form>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Menu</p>
        <div className="rounded-2xl bg-white shadow-sm divide-y divide-slate-100">
          <a href="/transaksi/pindah-dana" className="block px-4 py-3 text-sm text-slate-700 hover:bg-pink-50">
            Pindah Dana
          </a>
          <a href="/pengaturan/sumber-dana" className="block px-4 py-3 text-sm text-slate-700 hover:bg-pink-50">
            Sumber Dana
          </a>
          <a href="/pengaturan/kategori" className="block px-4 py-3 text-sm text-slate-700 hover:bg-pink-50">
            Kategori
          </a>
          <a href="/pengaturan/target" className="block px-4 py-3 text-sm text-slate-700 hover:bg-pink-50">
            Target Keuangan
          </a>
        </div>
      </div>

      <form action={logoutAction}>
        <Button type="submit" variant="outline" className="w-full gap-2 border-expense/30 text-expense hover:bg-red-50">
          <LogOut className="size-4" />
          Keluar
        </Button>
      </form>
    </div>
  );
}