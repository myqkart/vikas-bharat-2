import AdminConsole from "@/components/admin/AdminConsole";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const initiallyAuthed = await getAdminSession();
  return <AdminConsole initiallyAuthed={initiallyAuthed} />;
}
