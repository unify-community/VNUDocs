import { Text } from "@astryxdesign/core/Text";
import { stripSamplePrefix } from "@/lib/format";

/** Tên các tệp chứng cứ. Chưa có API xem tệp nên chưa mở được. */
export function EvidenceList({ files }: { files: readonly string[] }) {
  if (files.length === 0) {
    return (
      <Text as="p" display="block" color="secondary">
        Không có tệp đính kèm.
      </Text>
    );
  }
  return (
    <>
      <ul className="evidence-list">
        {files.map((file) => (
          <li key={file}>{stripSamplePrefix(file)}</li>
        ))}
      </ul>
      <Text as="p" display="block" type="supporting" className="mt-2">
        Chưa mở được tệp ở bản xem thử.
      </Text>
    </>
  );
}
