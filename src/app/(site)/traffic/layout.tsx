import { TrafficSubnav } from "@/features/traffic/traffic-subnav";

/** Khu vực Traffic User: dùng chung header/footer KDigital, thêm thanh điều hướng riêng. */
export default function TrafficLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TrafficSubnav />
      {children}
    </>
  );
}
