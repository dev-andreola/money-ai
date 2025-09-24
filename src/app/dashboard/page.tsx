import { getServerSession } from "@/lib/session";

export default async function DashboardPage() {
  const session = await getServerSession();
  const name = session?.user?.name ?? "";
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2">Bem-vindo{ name ? ", " + name : "" }.</p>
    </div>
  );
}
