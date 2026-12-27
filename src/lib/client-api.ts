"use client";
import { createAuthClient } from "better-auth/react";
import type { UploadMetadata } from "@/modules/document/document.types";
import type { Onboarding } from "@/modules/user/user.types";
export const authClient = createAuthClient();
export const signIn = () =>
  authClient.signIn.social({ provider: "google", callbackURL: "/" });

async function post(path: string, data: unknown) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}
export function onboard(
  profile: Omit<Onboarding, "terms" | "privacy"> & {
    terms: boolean;
    privacy: boolean;
  },
) {
  return post("account", profile);
}
export async function uploadDocument(file: File, metadata: UploadMetadata) {
  const { id, mime, url } = await post("upload", {
    ...metadata,
    filename: file.name,
    sizeBytes: file.size,
  });
  const result = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": mime },
    body: file,
  });
  if (!result.ok) throw new Error("R2_UPLOAD_FAILED");
  return post("upload/" + id + "/confirm", {});
}
