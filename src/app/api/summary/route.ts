import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { z } from "zod";
import { getMonthlySummary } from "@/lib/summary";

const querySchema = z.object({
  year: z.coerce.number().int().min(1970),
  month: z.coerce.number().int().min(1).max(12),
  bankAccountId: z.string().optional(),
  categoryId: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse(Object.fromEntries(searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { year, month, bankAccountId, categoryId } = parsed.data;
  const summary = await getMonthlySummary({ userId: session.user.id, year, month, bankAccountId, categoryId });
  return NextResponse.json(summary);
}
