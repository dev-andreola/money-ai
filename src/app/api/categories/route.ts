import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(64),
  type: z.enum(["INCOME", "EXPENSE"]),
});

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await prisma.category.findMany({
    where: { userId: session.user.id, isDeleted: false },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { name, type } = parsed.data;

  // enforce max 5 per type
  const count = await prisma.category.count({ where: { userId: session.user.id, isDeleted: false, type } });
  if (count >= 5) return NextResponse.json({ error: `Limite de 5 categorias de ${type === "INCOME" ? "ganhos" : "gastos"} atingido` }, { status: 400 });

  // restore if soft-deleted
  const existing = await prisma.category.findUnique({ where: { userId_type_name: { userId: session.user.id, type, name } } });
  if (existing && existing.isDeleted) {
    const restored = await prisma.category.update({ where: { id: existing.id }, data: { isDeleted: false } });
    return NextResponse.json(restored, { status: 201 });
  }

  try {
    const row = await prisma.category.create({ data: { userId: session.user.id, name, type } });
    return NextResponse.json(row, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao criar categoria";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
