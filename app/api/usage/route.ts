import { FilterError, getUsage } from "../../../lib/usage";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    return Response.json(getUsage(Object.fromEntries(params)));
  } catch (error) {
    if (error instanceof FilterError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
