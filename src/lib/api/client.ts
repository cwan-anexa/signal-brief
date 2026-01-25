import { isApiSuccess, isApiError } from "@/contracts/digest";

/**
 * Generic POST helper with type-safe response handling
 * Returns discriminated union of success/error
 */
export async function postJson<T>(
  url: string,
  body: unknown
): Promise<{ success: true; data: T; requestId: string } | { success: false; message: string; requestId: string }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (isApiSuccess(data)) {
    return { success: true, data: data.data as T, requestId: data.requestId };
  } else if (isApiError(data)) {
    return { success: false, message: data.message, requestId: data.requestId };
  } else {
    throw new Error('Unexpected API response format');
  }
}
