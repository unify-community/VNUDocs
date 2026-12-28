import { handleAuth } from "@/modules/auth/auth.service";
export function GET(request: Request) {
  return handleAuth(request);
}
export const POST = GET;
