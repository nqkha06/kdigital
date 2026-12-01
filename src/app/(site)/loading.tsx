import { Container } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";

/** Trạng thái đang tải dùng chung cho các trang công khai. */
export default function Loading() {
  return (
    <Container className="py-20" aria-busy="true" aria-live="polite">
      <span className="sr-only">Đang tải nội dung…</span>
      <Skeleton className="h-12 w-3/4 max-w-2xl" />
      <Skeleton className="mt-4 h-5 w-1/2 max-w-xl" />
      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </Container>
  );
}
