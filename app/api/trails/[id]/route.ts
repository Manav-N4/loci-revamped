import { getTrail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const t = getTrail(id);
  return t ? Response.json(t) : Response.json({ error: "not found" }, { status: 404 });
}
