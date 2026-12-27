import { TextInput } from "@astryxdesign/core/TextInput";
import { toStatus } from "@/components/to-status";
import type { Identity } from "@/lib/takedown-form";

interface IdentityFieldsProps {
  value: Identity;
  onChange: (change: Partial<Identity>) => void;
  errors: Partial<Record<keyof Identity, string>>;
}

/** Thông tin định danh của bên yêu cầu và bên phản đối, cùng một bộ ô. */
export function IdentityFields({
  value,
  onChange,
  errors,
}: IdentityFieldsProps) {
  const getProps = (name: keyof Identity) => ({
    "aria-required": true,
    size: "lg" as const,
    value: value[name],
    onChange: (text: string) => onChange({ [name]: text }),
    status: toStatus(errors[name]),
  });
  return (
    <>
      <div className="setup-pair">
        <div data-field="name">
          <TextInput label="Họ tên" autoComplete="name" {...getProps("name")} />
        </div>
        <div data-field="email">
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            {...getProps("email")}
          />
        </div>
      </div>
      <div className="setup-pair">
        <div data-field="phone">
          <TextInput
            label="Số điện thoại"
            type="tel"
            autoComplete="tel"
            {...getProps("phone")}
          />
        </div>
        <div data-field="idNumber">
          <TextInput
            label="Số giấy tờ tùy thân"
            placeholder="CCCD, CMND hoặc hộ chiếu"
            autoComplete="off"
            autoCapitalize="characters"
            hasAutoCorrect={false}
            hasSpellCheck={false}
            {...getProps("idNumber")}
          />
        </div>
      </div>
      <div data-field="address">
        <TextInput
          label="Địa chỉ liên hệ"
          autoComplete="street-address"
          {...getProps("address")}
        />
      </div>
    </>
  );
}
