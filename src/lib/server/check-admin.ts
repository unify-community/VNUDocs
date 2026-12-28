import "server-only";
import { member } from "@/modules/user/user.service";
import { Failure } from "./http";

/** Lỗi khác, như mất cơ sở dữ liệu, được ném ra chứ không coi là không có quyền. */
export async function checkAdmin(request: Request): Promise<boolean> {
  try {
    await member(request, "admin");
    return true;
  } catch (error) {
    if (error instanceof Failure) return false;
    throw error;
  }
}
