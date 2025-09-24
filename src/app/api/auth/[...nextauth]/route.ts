import NextAuth from "next-auth/next";
import { authOptions } from "@/lib/auth";

// Cast to unblock TS issues across Next.js/App Router + next-auth v4 typings
type NextAuthFactory = (o: typeof authOptions) => (req: Request) => Promise<Response>;
const handler = (NextAuth as unknown as NextAuthFactory)(authOptions);

export { handler as GET, handler as POST };
