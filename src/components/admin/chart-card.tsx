import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

/** Thẻ của một biểu đồ. `isWide` chiếm hai cột trên màn hình rộng. */
export function ChartCard({
  title,
  note,
  isWide = false,
  children,
}: {
  title: string;
  note?: string;
  isWide?: boolean;
  children: ReactNode;
}) {
  return (
    <section data-wide={isWide} className="admin-card chart-card">
      <div>
        <Heading level={3} className="admin-card-title">
          {title}
        </Heading>
        {note !== undefined && (
          <Text as="p" display="block" color="secondary">
            {note}
          </Text>
        )}
      </div>
      {children}
    </section>
  );
}

/** Chữ thay cho biểu đồ khi chưa có gì để vẽ. */
export function NoData({ children }: { children: string }) {
  return (
    <Text as="p" display="block" color="secondary">
      {children}
    </Text>
  );
}

/** Biểu đồ phụ, đóng sẵn để trang chỉ còn những gì cần xem trước. */
export function MoreCharts({
  summary,
  children,
}: {
  summary: string;
  children: ReactNode;
}) {
  return (
    <details className="more-charts">
      <summary>{summary}</summary>
      <div className="chart-grid">{children}</div>
    </details>
  );
}
