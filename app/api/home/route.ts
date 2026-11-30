import { homeData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(homeData());
}
