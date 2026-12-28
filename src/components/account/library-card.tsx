import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Logo } from "@/components/site/logo";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels, schoolNames } from "@/lib/labels";
import type { School, User } from "@/lib/types";
import { tiltCard } from "@/components/motion/play-props";

export interface LibraryCardProps extends Pick<
  User,
  "id" | "nickname" | "avatarUrl" | "faculty" | "cohort"
> {
  /** null khi chưa chọn. */
  school: School | null;
  /** Phần thêm ở cuối thẻ, ví dụ điểm trong kỳ. */
  children?: ReactNode;
}

/** Thẻ thư viện của một người. Phần chưa điền hiện chữ gợi ý thay chỗ. */
export function LibraryCard({
  id,
  nickname,
  avatarUrl,
  school,
  faculty,
  cohort,
  children,
}: LibraryCardProps) {
  const study = [faculty.trim(), cohort.trim()].filter(Boolean).join(", ");
  return (
    <section aria-label="Thẻ thư viện" {...tiltCard} className="library-card">
      <div className="library-card-head">
        <Heading level={2} color="inherit" className="text-xl">
          Thẻ thư viện
        </Heading>
        <Logo variant="mono" className="h-6" />
      </div>
      <div className="library-card-body">
        <div className="library-card-owner">
          <UserAvatar
            userId={id}
            nickname={nickname}
            avatarUrl={avatarUrl}
            school={school}
            size={72}
            isDecorative
          />
          <div className="min-w-0">
            <Text
              as="p"
              display="block"
              weight="bold"
              className="library-card-name"
            >
              {nickname.trim() || "Nickname của bạn"}
            </Text>
            <Text as="p" display="block">
              {school === null ? "Trường của bạn" : schoolLabels[school]}
            </Text>
            {school !== null && school !== "OTHER" && (
              <Text as="p" display="block" type="supporting" color="secondary">
                {schoolNames[school]}
              </Text>
            )}
          </div>
        </div>
        <Text
          as="p"
          display="block"
          color="secondary"
          className="library-card-study"
        >
          {study || "Khoa và khóa của bạn"}
        </Text>
        {children}
      </div>
    </section>
  );
}
