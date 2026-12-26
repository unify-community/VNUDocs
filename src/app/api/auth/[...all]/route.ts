import { auth } from "@/modules/auth/auth.service";
export function GET(request: Request) {
  return auth().handler(request);
}
export const POST = GET;
