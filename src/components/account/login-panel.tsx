"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Logo } from "@/components/site/logo";
import { getPageRedirect } from "@/lib/account-access";
import { getErrorMessage } from "@/lib/api-error";
import { getSafeNext } from "@/lib/safe-next";
import { useSession } from "@/lib/session/session-provider";

interface LoginCardProps {
  onContinue?: () => void;
  isOpening?: boolean;
  /** Vì sao chưa đăng nhập được. */
  notice?: string;
}

function CardShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="account-card login-card">
      <Logo className="mx-auto h-15" />
      <Heading level={1} type="display-3" className="mt-4">
        {title}
      </Heading>
      {children}
    </div>
  );
}

/** Logo chính thức, đặt trên nền trắng theo quy định của Google. */
const GoogleMark = () => (
  <span className="google-mark">
    <Image src="/google.svg" alt="" width={20} height={20} />
  </span>
);

const Notice = ({ children }: { children?: string }) => (
  <p role="status" className="mt-3 empty:hidden">
    {children}
  </p>
);

export function LoginCard({ onContinue, isOpening, notice }: LoginCardProps) {
  return (
    <CardShell title="Đăng nhập VNUDocs">
      <Text as="p" display="block" type="large" className="mt-2.5 mb-6">
        Dùng email VNU của bạn, ví dụ ten@vnu.edu.vn.
      </Text>
      <Button
        variant="primary"
        size="lg"
        label="Tiếp tục với Google"
        icon={<GoogleMark />}
        isLoading={isOpening}
        onClick={onContinue}
        className="h-auto min-h-14 w-full py-2 text-lg"
      />
      <Notice>{notice}</Notice>
      <Text as="p" display="block" className="account-divider mt-5.5">
        Chỉ muốn xem và tải tài liệu? Bạn không cần đăng nhập.{" "}
        <Link
          href="/search"
          weight="semibold"
          hasUnderline
          className="inline py-2.5"
        >
          Tìm tài liệu
        </Link>
      </Text>
    </CardShell>
  );
}

/** Google trả về một tài khoản không có email VNU. Không hiện địa chỉ đó. */
function WrongDomainCard({
  onContinue,
  isOpening,
  notice,
  next,
}: LoginCardProps & { next: string }) {
  return (
    <CardShell title="Email này không dùng được">
      <Text as="p" display="block" type="large" className="mt-2.5 mb-6">
        VNUDocs chỉ nhận email VNU. Hãy chọn lại tài khoản do trường cấp, ví dụ
        ten@vnu.edu.vn.
      </Text>
      <VStack gap={2}>
        <Button
          variant="primary"
          size="lg"
          label="Chọn tài khoản khác"
          isLoading={isOpening}
          onClick={onContinue}
          className="h-auto min-h-14 w-full py-2 text-lg"
        />
        <Notice>{notice}</Notice>
        <Button
          variant="ghost"
          size="lg"
          label="Để sau"
          href={next}
          className="w-full"
        />
      </VStack>
    </CardShell>
  );
}

export function LoginPanel() {
  const session = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const [notice, setNotice] = useState(
    error === "failed"
      ? "Chưa đăng nhập được với Google. Bấm Tiếp tục để thử lại."
      : "",
  );
  const [isOpening, setIsOpening] = useState(false);
  const next = getSafeNext(searchParams.get("next"));
  // Trang đích tự xử lý tài khoản bị khóa, nên ở đây chỉ lo phần thiết lập.
  const destination =
    session.user === null
      ? null
      : session.status === "locked"
        ? next
        : (getPageRedirect(session, next) ?? next);

  // Gồm cả lúc vừa bấm nút lẫn người đã đăng nhập từ trước.
  useEffect(() => {
    if (destination !== null) router.replace(destination);
  }, [destination, router]);

  const continueWithGoogle = async () => {
    if (isOpening) return;
    setNotice("");
    setIsOpening(true);
    try {
      await session.signIn(next);
    } catch (problem) {
      setNotice(getErrorMessage(problem));
    }
    setIsOpening(false);
  };

  const cardProps = {
    onContinue: () => void continueWithGoogle(),
    isOpening,
    notice,
  };
  return error === "domain" ? (
    <WrongDomainCard {...cardProps} next={next} />
  ) : (
    <LoginCard {...cardProps} />
  );
}
