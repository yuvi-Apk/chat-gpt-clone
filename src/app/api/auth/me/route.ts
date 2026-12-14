import { NextResponse } from "next/server";

import { apiHandler } from "@/lib/api/api-handler";
import { successBody } from "@/lib/api/api-response";
import { requireUser } from "@/lib/auth/current-user";

export const GET = apiHandler(async (request) => {
  const user = await requireUser(request);
  return NextResponse.json(successBody(user));
});
