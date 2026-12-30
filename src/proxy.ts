import { NextResponse, type NextRequest } from "next/server";

/**
 * Trả đúng mã 404 cho người không phải quản trị viên. Trang đã bắt đầu gửi thì
 * không đổi được mã nữa, nên phải hỏi quyền ở đây. Layout và từng trang quản trị
 * vẫn tự kiểm tra lại, tệp này không phải lớp bảo vệ duy nhất.
 */
export async function proxy(request: NextRequest) {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    return NextResponse.next();
  }
  try {
    const { checkAdmin } = await import("@/lib/server/check-admin");
    if (await checkAdmin(request)) return NextResponse.next();
    const { recordEvent } = await import("@/lib/server/security-log");
    await recordEvent(request, "admin_denied");
  } catch {
    // Chưa hỏi được quyền thì để layout hỏi lại và hiện trang lỗi.
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL("/khong-tim-thay", request.url), {
    status: 404,
  });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
