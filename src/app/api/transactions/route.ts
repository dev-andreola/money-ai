import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  bankAccountId: z.string().min(1),
  categoryId: z.string().min(1),
  amount: z.number().int().positive(),
  occurredAt: z.string().transform((s) => new Date(s)),
  note: z.string().max(256).optional(),
});

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await prisma.transaction.findMany({
    where: { userId: session.user.id },
    orderBy: { occurredAt: "desc" },
    include: { category: true, bankAccount: true },
    take: 200,
  });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;

  try {
    // Validate ownership
    const [acc, cat] = await Promise.all([
      prisma.bankAccount.findFirst({ where: { id: data.bankAccountId, userId: session.user.id, isDeleted: false } }),
      prisma.category.findFirst({ where: { id: data.categoryId, userId: session.user.id, isDeleted: false } }),
    ]);
    if (!acc || !cat) return NextResponse.json({ error: "Conta ou categoria inválida" }, { status: 400 });

    const created = await prisma.transaction.create({ data: { ...data, userId: session.user.id } });
    return NextResponse.json(created, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao criar transação";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
