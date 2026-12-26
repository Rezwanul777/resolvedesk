import { request } from "@/lib/api-client";
import type { User } from "@/types/auth";

export function uploadProfileImage(file: File) {
  const body = new FormData();
  body.append("profileImage", file);
  return request<User>("/user/profile-image", { method: "PATCH", body });
}
