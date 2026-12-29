import { handleAuth } from "@/modules/auth/auth.service";
export async function GET(request: Request) {
  const response = await handleAuth(request);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}
export const POST = GET;
