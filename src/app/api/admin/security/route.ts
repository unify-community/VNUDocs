import { api } from "@/lib/server/http";
import { securityReport } from "@/modules/security/security.service";
export const GET = api(async (req) => Response.json(await securityReport(req)));
