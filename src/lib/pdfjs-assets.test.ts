import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Các tệp này được chép từ pdfjs-dist. Nâng gói mà quên chép lại thì test báo.
describe("public/pdfjs", () => {
  it.each(["standard_fonts", "wasm", "iccs"])(
    "%s khớp với gói pdfjs-dist đang cài",
    (folder) => {
      const own = join("public/pdfjs", folder);
      const source = join("node_modules/pdfjs-dist", folder);
      for (const name of readdirSync(own)) {
        expect(
          readFileSync(join(own, name)).equals(
            readFileSync(join(source, name)),
          ),
          name,
        ).toBe(true);
      }
    },
  );
});
