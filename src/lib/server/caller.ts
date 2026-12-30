import { toIpCaller } from "./ip-caller";
import { rate } from "./rate-limit";

export { toIpCaller };

/** Cả trường có thể chung một địa chỉ mạng, nên mức này để rộng. */
const READS_PER_MINUTE = 120;

/** Dữ liệu công khai phải hỏi cơ sở dữ liệu. Mỗi `action` đếm riêng. */
export const limitReads = (req: Request, action: string) =>
  rate(action, toIpCaller(req), READS_PER_MINUTE);
