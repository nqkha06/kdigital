import Link from "next/link";

import type { Settings } from "@/server/content/settings";

/** Thanh thông báo chương trình — bật/tắt trong Admin › Cài đặt website. */
export function AnnouncementBar({ announcement }: { announcement: Settings["announcement"] }) {
  const { enabled, message, href, linkLabel } = announcement;
  if (!enabled || !message) return null;

  return (
    <div className="bg-navy text-navy-foreground">
      <p className="mx-auto max-w-[1200px] px-5 py-2.5 text-center text-sm sm:px-8">
        {message}
        {href && linkLabel && (
          <>
            {" "}
            <Link href={href} className="font-medium text-white underline underline-offset-4 hover:no-underline">
              {linkLabel}
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
