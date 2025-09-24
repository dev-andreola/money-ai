import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(64),
  initialBalance: z.number().int().nonnegative(),
});

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const accounts = await prisma.bankAccount.findMany({
    where: { userId: session.user.id, isDeleted: false },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(accounts);
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, initialBalance } = parsed.data;

  // enforce max 5 active accounts
  const count = await prisma.bankAccount.count({ where: { userId: session.user.id, isDeleted: false } });
  if (count >= 5) return NextResponse.json({ error: "Limite de 5 contas atingido" }, { status: 400 });

  try {
    // if exists soft-deleted, restore
    const existing = await prisma.bankAccount.findUnique({
      where: { userId_name: { userId: session.user.id, name } },
    });
    if (existing && existing.isDeleted) {
      const restored = await prisma.bankAccount.update({
        where: { id: existing.id },
        data: { isDeleted: false, initialBalance },
      });
      return NextResponse.json(restored, { status: 201 });
    }

    const account = await prisma.bankAccount.create({
      data: { userId: session.user.id, name, initialBalance },
    });
    return NextResponse.json(account, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao criar conta";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
