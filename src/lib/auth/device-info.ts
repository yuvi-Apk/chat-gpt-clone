import "server-only";

import type { NextRequest } from "next/server";

import type { DeviceInfo } from "./session-service";

// Stored on the session so a user can tell their devices apart.
export function readDeviceInfo(request: NextRequest): DeviceInfo {
  return {
    userAgent: request.headers.get("user-agent")?.slice(0, 500) ?? null, // long enough for any real browser
    ip: readClientIp(request),
  };
}

// x-real-ip is set by the hosting proxy. In x-forwarded-for the browser can write the first
// entries, so only the last one (appended by our proxy) is trustworthy.
function readClientIp(request: NextRequest): string | null {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",").at(-1)?.trim() || null;
}
