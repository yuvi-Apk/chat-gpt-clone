"use client";

import { toast } from "@/components/ui/toast";

// For a mutation's onError. ApiClientError messages are safe to show; they come from ApiError.
export function showErrorToast(title: string, error: Error) {
  toast.add({ title, description: error.message, type: "error" });
}
