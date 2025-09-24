import { prisma } from "@/lib/prisma";

export type MonthlySummary = {
  month: string; // YYYY-MM
  openingBalance: number;
  totalIncome: number;
  totalExpense: number;
  closingBalance: number;
};

export async function getMonthlySummary(params: {
  userId: string;
  year: number;
  month: number; // 1-12
  bankAccountId?: string;
  categoryId?: string;
}): Promise<MonthlySummary> {
  const { userId, year, month, bankAccountId, categoryId } = params;
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const whereTxBase = {
    userId,
    ...(bankAccountId ? { bankAccountId } : {}),
    ...(categoryId ? { categoryId } : {}),
  } as const;

  // Opening balance = sum of initial balances of involved accounts + net of transactions before month
  const accounts = await prisma.bankAccount.findMany({
    where: { userId, isDeleted: false, ...(bankAccountId ? { id: bankAccountId } : {}) },
    select: { id: true, initialBalance: true },
  });
  const initialTotal = accounts.reduce((acc, a) => acc + a.initialBalance, 0);

  const beforeTx = await prisma.transaction.findMany({
    where: { ...whereTxBase, occurredAt: { lt: start } },
    select: { amount: true, category: { select: { type: true } } },
  });
  const beforeNet = beforeTx.reduce((sum, t) => sum + (t.category.type === "INCOME" ? t.amount : -t.amount), 0);
  const openingBalance = initialTotal + beforeNet;

  // Month totals
  const monthTx = await prisma.transaction.findMany({
    where: { ...whereTxBase, occurredAt: { gte: start, lt: end } },
    select: { amount: true, category: { select: { type: true } } },
  });
  const totalIncome = monthTx.filter(t => t.category.type === "INCOME").reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTx.filter(t => t.category.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const closingBalance = openingBalance + totalIncome - totalExpense;

  return {
    month: `${year}-${String(month).padStart(2, "0")}`,
    openingBalance,
    totalIncome,
    totalExpense,
    closingBalance,
  };
}
