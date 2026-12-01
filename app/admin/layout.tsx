import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | Vikas Bharat",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f7f3ea_0%,#fff_42%,#f3eee3_100%)] text-ink">
      {children}
    </div>
  );
}
