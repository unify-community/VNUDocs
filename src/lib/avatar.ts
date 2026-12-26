export const avatarTones = ["blue", "pink", "purple"] as const;
export type AvatarTone = (typeof avatarTones)[number];

/** Màu nền avatar cố định theo id: đổi nickname hay tải lại trang vẫn giữ màu. */
export function getAvatarTone(userId: string): AvatarTone {
  let hash = 0;
  for (const character of userId) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  }
  return avatarTones[hash % avatarTones.length] ?? "blue";
}
