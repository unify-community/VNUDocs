import { sql, type SQL } from "drizzle-orm";

/** Một danh sách JSON lấy từ câu truy vấn con, để gộp nhiều số liệu một lượt. */
export const jsonList = (query: SQL) =>
  sql`(select coalesce(json_agg(item), '[]'::json) from (${query}) item)`;

/** Đổi một mốc giờ sang giờ Việt Nam. */
export const vnTime = (column: SQL) =>
  sql`(${column} at time zone 'Asia/Ho_Chi_Minh')`;
