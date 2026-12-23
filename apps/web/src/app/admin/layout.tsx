import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin · The Great Indian Auto Chaos", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-cream">
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
