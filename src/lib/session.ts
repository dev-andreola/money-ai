import { getServerSession as getServerSessionOrig } from "next-auth/next";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth";

type GetServerSession = (options?: unknown) => Promise<unknown>;
const getServerSessionUntyped = getServerSessionOrig as unknown as GetServerSession;

export async function getServerSession(): Promise<Session | null> {
  const sessionUnknown = await getServerSessionUntyped(authOptions as unknown);
  return sessionUnknown as Session | null;
}
