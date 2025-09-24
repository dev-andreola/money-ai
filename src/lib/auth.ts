import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: { strategy: "database" },
  pages: {
    signIn: "/", // landing doubles as sign-in
  },
  callbacks: {
    async session({ session, user }: { session: { user?: { id?: string } }; user: { id: string } }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
    async signIn({ user }: { user?: { id?: string } }) {
      // Ensure default categories exist for this user
      if (!user?.id) return true;
      await ensureDefaultCategories(user.id);
      return true;
    },
  },
};

async function ensureDefaultCategories(userId: string) {
  const incomeDefaults = ["Salário", "Investimentos", "Outros"];
  const expenseDefaults = ["Alimentação", "Transporte", "Lazer"];

  await prisma.$transaction(async (tx) => {
    // Upsert income defaults
    for (const name of incomeDefaults) {
      await tx.category.upsert({
        where: { userId_type_name: { userId, type: "INCOME", name } },
        update: { isDeleted: false },
        create: { userId, type: "INCOME", name },
      });
    }

    // Upsert expense defaults
    for (const name of expenseDefaults) {
      await tx.category.upsert({
        where: { userId_type_name: { userId, type: "EXPENSE", name } },
        update: { isDeleted: false },
        create: { userId, type: "EXPENSE", name },
      });
    }
  });
}
