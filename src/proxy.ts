import { NextResponse, type NextRequest } from "next/server";

/**
 * Kiểm tra lạc quan cho khu vực /admin: chưa có cookie phiên → chuyển tới trang đăng nhập.
 * Việc xác thực thật (phiên còn hạn, tài khoản còn hoạt động, quyền) diễn ra phía server trong từng trang/action.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  if (!request.cookies.has("kd_admin_session")) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
