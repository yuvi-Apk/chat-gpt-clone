import "server-only";

import type { NextRequest } from "next/server";

import type { DeviceInfo } from "./session-service";

// Stored on the session so a user can tell their devices apart.
export function readDeviceInfo(request: NextRequest): DeviceInfo {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return {
    userAgent: request.headers.get("user-agent")?.slice(0, 500) ?? null, // long enough for any real browser
    ip: forwardedFor?.split(",")[0]?.trim() || request.headers.get("x-real-ip"),
  };
}
