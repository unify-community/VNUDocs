import { TextArea } from "@astryxdesign/core/TextArea";
import { toStatus } from "@/components/to-status";

interface EvidenceInputProps {
  label: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
  error: string | undefined;
}

/** Ô ghi liên kết hoặc mô tả giấy tờ, mỗi dòng một mục. */
export function EvidenceInput({
  label,
  description,
  value,
  onChange,
  error,
}: EvidenceInputProps) {
  return (
    <TextArea
      aria-required
      label={label}
      description={description}
      placeholder="Mỗi dòng một liên kết hoặc một mô tả"
      rows={3}
      value={value}
      onChange={onChange}
      status={toStatus(error)}
    />
  );
}
