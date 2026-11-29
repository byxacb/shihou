import { handleRiceReturn } from "@/lib/rice-return";

export async function GET(req) {
  return handleRiceReturn(req);
}
