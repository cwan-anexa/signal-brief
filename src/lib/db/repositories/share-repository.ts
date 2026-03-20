/**
 * Share Repository
 *
 * Implements the repository pattern for share link data access.
 *
 * Key Concepts:
 * - Secure token generation: nanoid(21) for URL-safe, high-entropy tokens
 * - UNIQUE constraint on share_token prevents duplicates
 * - Auth-optional: created_by can be null for anonymous shares
 * - Tiered expiry: anonymous (7 days), authenticated (30 days)
 * - Revocation: soft delete via revoked_at timestamp
 *
 * @see src/lib/db/types.ts for Share types
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/db/client";
import { DatabaseError } from "./brief-config-repository";
import { nanoid } from "nanoid";

/**
 * Share row type from database
 */
export type Share = Tables<"shares">;

/**
 * Share insert type (for creating new shares)
 */
export type ShareInsert = TablesInsert<"shares">;

/**
 * Share update type (for updating existing shares)
 */
export type ShareUpdate = TablesUpdate<"shares">;

/**
 * Share with related brief delivery data (for viewing)
 */
export interface ShareWithDigest extends Share {
  digest: {
    id: string;
    brief_id: string;
    run_date: string;
    content: unknown;
    status: string;
  } | null;
}

/**
 * Generate a secure, URL-safe share token
 *
 * Uses nanoid with 21 characters for high entropy (132 bits)
 * URL-safe: only uses A-Za-z0-9_- (no +, /, =)
 *
 * @returns Secure token string
 *
 * @example
 * ```ts
 * const token = generateShareToken();
 * // "V1StGXR8_Z5jdHi6B-myT"
 * ```
 */
export function generateShareToken(): string {
  return nanoid(21);
}

/**
 * Calculate expiry date based on actor type
 *
 * - Anonymous: 7 days from now
 * - Authenticated: 30 days from now
 *
 * @param isAuthenticated - Whether the share creator is authenticated
 * @returns ISO timestamp for expiry
 *
 * @example
 * ```ts
 * const anonExpiry = calculateExpiry(false);  // +7 days
 * const authExpiry = calculateExpiry(true);   // +30 days
 * ```
 */
export function calculateExpiry(isAuthenticated: boolean): string {
  const now = new Date();
  const daysToAdd = isAuthenticated ? 30 : 7;
  now.setDate(now.getDate() + daysToAdd);
  return now.toISOString();
}

/**
 * Create a new share with automatic token generation
 *
 * Handles token collision by retrying up to maxRetries times.
 * Sets expiry based on whether created_by is present.
 *
 * @param params - Share creation parameters
 * @param maxRetries - Maximum collision retry attempts (default: 2)
 * @returns Created share record
 * @throws {DatabaseError} If creation fails after all retries
 *
 * @example
 * ```ts
 * // Authenticated user share
 * const share = await create({
 *   briefDeliveryId: "delivery-uuid",
 *   createdBy: "user-uuid",
 *   signalId: null,
 * });
 *
 * // Anonymous user share
 * const anonShare = await create({
 *   briefDeliveryId: "delivery-uuid",
 *   createdBy: null,
 *   signalId: "signal-123",
 * });
 * ```
 */
export async function create(
  params: {
    briefDeliveryId: string;
    createdBy: string | null;
    signalId?: string | null;
    /** @deprecated Use briefDeliveryId instead */
    digestId?: string;
    /** @deprecated Use signalId instead */
    developmentId?: string | null;
  },
  maxRetries = 2,
): Promise<Share> {
  const supabase = getSupabaseServerClient();
  // Support legacy callers that still pass digestId / developmentId
  const resolvedDeliveryId = params.briefDeliveryId ?? params.digestId ?? "";
  const resolvedSignalId = params.signalId ?? params.developmentId ?? null;
  const isAuthenticated = params.createdBy !== null;

  let lastError: Error | null = null;

  // Retry loop for token collisions
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const token = generateShareToken();
    const expiresAt = calculateExpiry(isAuthenticated);

    const shareData: ShareInsert = {
      share_token: token,
      brief_delivery_id: resolvedDeliveryId,
      created_by: params.createdBy,
      signal_id: resolvedSignalId,
      expires_at: expiresAt,
    };

    const { data, error } = await supabase
      .from("shares")
      .insert(shareData)
      .select()
      .single();

    // Success!
    if (!error && data) {
      return data;
    }

    // Check if it's a token collision (unique constraint violation)
    // PostgreSQL error code 23505 = unique_violation
    if (error?.code === "23505" && attempt < maxRetries) {
      lastError = error;
      continue; // Retry with new token
    }

    // Other error or max retries reached
    throw new DatabaseError(
      `Failed to create share: ${error?.message ?? "Unknown error"}`,
      error?.code,
      error?.details,
      error?.hint,
    );
  }

  // Should never reach here, but TypeScript needs it
  throw new DatabaseError(
    `Failed to create share after ${maxRetries} retries: ${lastError?.message ?? "Token collision"}`,
    "SHARE_CREATE_FAILED",
  );
}

/**
 * Find a share by its token
 *
 * Only returns non-revoked shares.
 * Includes related brief delivery data.
 *
 * @param token - Share token string
 * @returns Share with brief delivery, or null if not found/revoked
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const share = await findByToken("V1StGXR8_Z5jdHi6B-myT");
 * if (share) {
 *   console.log(share.digest?.content);
 * }
 * ```
 */
export async function findByToken(
  token: string,
): Promise<ShareWithDigest | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("shares")
    .select(
      `
      *,
      digest:brief_deliveries (
        id,
        brief_id,
        run_date,
        content,
        status
      )
    `,
    )
    .eq("share_token", token)
    .is("revoked_at", null) // Only non-revoked shares
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find share by token: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data as ShareWithDigest;
}

/**
 * Find a share by ID
 *
 * @param id - Share UUID
 * @returns Share if found, null otherwise
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const share = await findById("share-uuid");
 * ```
 */
export async function findById(id: string): Promise<Share | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("shares")
    .select("*")
    .eq("id", id)
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to find share by ID: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Find all shares for a brief delivery (ordered by created_at descending)
 *
 * @param briefDeliveryId - BriefDelivery UUID
 * @param includeRevoked - Whether to include revoked shares (default: false)
 * @returns Array of shares
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const activeShares = await findByBriefDelivery("delivery-id");
 * const allShares = await findByBriefDelivery("delivery-id", true);
 * ```
 */
export async function findByBriefDelivery(
  briefDeliveryId: string,
  includeRevoked = false,
): Promise<Share[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("shares")
    .select("*")
    .eq("brief_delivery_id", briefDeliveryId)
    .order("created_at", { ascending: false });

  if (!includeRevoked) {
    query = query.is("revoked_at", null);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find shares by brief delivery: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Find all shares for a brief delivery (alias for backward compat)
 *
 * @deprecated Use findByBriefDelivery instead
 */
export async function findByDigest(
  digestId: string,
  includeRevoked = false,
): Promise<Share[]> {
  return findByBriefDelivery(digestId, includeRevoked);
}

/**
 * Find all shares created by a user (ordered by created_at descending)
 *
 * @param userId - User UUID
 * @param includeRevoked - Whether to include revoked shares (default: false)
 * @returns Array of shares
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const userShares = await findByCreator("user-id");
 * ```
 */
export async function findByCreator(
  userId: string,
  includeRevoked = false,
): Promise<Share[]> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("shares")
    .select("*")
    .eq("created_by", userId)
    .order("created_at", { ascending: false });

  if (!includeRevoked) {
    query = query.is("revoked_at", null);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to find shares by creator: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Update a share by ID
 *
 * @param id - Share UUID
 * @param updates - Partial share data to update
 * @returns Updated share, or null if not found
 * @throws {DatabaseError} If update fails
 *
 * @example
 * ```ts
 * const updated = await update("share-id", {
 *   expires_at: new Date(Date.now() + 60*24*60*60*1000).toISOString(), // +60 days
 * });
 * ```
 */
export async function update(
  id: string,
  updates: ShareUpdate,
): Promise<Share | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("shares")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to update share: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Revoke a share (soft delete)
 *
 * Sets revoked_at to current timestamp.
 * Revoked shares are excluded from findByToken queries.
 *
 * @param id - Share UUID
 * @returns Revoked share, or null if not found
 * @throws {DatabaseError} If revocation fails
 *
 * @example
 * ```ts
 * const revoked = await revoke("share-id");
 * ```
 */
export async function revoke(id: string): Promise<Share | null> {
  return update(id, { revoked_at: new Date().toISOString() });
}

/**
 * Revoke a share by token (soft delete)
 *
 * Convenience method for revoking by token instead of ID.
 *
 * @param token - Share token string
 * @returns Revoked share, or null if not found
 * @throws {DatabaseError} If revocation fails
 *
 * @example
 * ```ts
 * const revoked = await revokeByToken("V1StGXR8_Z5jdHi6B-myT");
 * ```
 */
export async function revokeByToken(token: string): Promise<Share | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("share_token", token)
    .is("revoked_at", null) // Only revoke if not already revoked
    .select()
    .single();

  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to revoke share by token: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data;
}

/**
 * Delete a share (hard delete)
 *
 * Permanently removes the share record.
 * Prefer revoke() for most use cases.
 *
 * @param id - Share UUID
 * @returns true if deleted, false if not found
 * @throws {DatabaseError} If deletion fails
 *
 * @example
 * ```ts
 * const deleted = await deleteShare("share-id");
 * ```
 */
export async function deleteShare(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { error, count } = await supabase
    .from("shares")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new DatabaseError(
      `Failed to delete share: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return (count ?? 0) > 0;
}

/**
 * Create multiple shares in a single batch insert
 *
 * Generates unique tokens for each item and inserts them in one round-trip.
 * Retries the entire batch with new tokens on unique constraint violations.
 *
 * @param items - Array of share creation parameters
 * @param maxRetries - Maximum collision retry attempts (default: 2)
 * @returns Array of created share records
 * @throws {DatabaseError} If creation fails after all retries
 *
 * @example
 * ```ts
 * const shares = await createBatch([
 *   { briefDeliveryId: "delivery-1", createdBy: "user-id", expiresAt: "2026-03-18T00:00:00Z" },
 *   { briefDeliveryId: "delivery-2", signalId: "signal-1", createdBy: "user-id", expiresAt: "2026-03-18T00:00:00Z" },
 * ]);
 * ```
 */
export async function createBatch(
  items: Array<{
    briefDeliveryId: string;
    signalId?: string | null;
    createdBy: string;
    expiresAt: string;
    /** @deprecated Use briefDeliveryId instead */
    digestId?: string;
    /** @deprecated Use signalId instead */
    developmentId?: string | null;
  }>,
  maxRetries = 2,
): Promise<Share[]> {
  if (items.length === 0) return [];

  const supabase = getSupabaseServerClient();

  /**
   * Note: On collision (23505), all tokens are regenerated for simplicity.
   * With nanoid(21) providing ~126 bits of entropy, collision probability
   * is negligible (~1 in 10^18). The retry is a safety net, not a common path.
   */
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const shareData: ShareInsert[] = items.map((item) => ({
      share_token: generateShareToken(),
      brief_delivery_id: item.briefDeliveryId ?? item.digestId ?? "",
      created_by: item.createdBy,
      signal_id: item.signalId ?? item.developmentId ?? null,
      expires_at: item.expiresAt,
    }));

    const { data, error } = await supabase
      .from("shares")
      .insert(shareData)
      .select();

    if (!error && data) {
      return data;
    }

    if (error?.code === "23505" && attempt < maxRetries) {
      lastError = error;
      continue;
    }

    throw new DatabaseError(
      `Failed to create share batch: ${error?.message ?? "Unknown error"}`,
      error?.code,
      error?.details,
      error?.hint,
    );
  }

  throw new DatabaseError(
    `Failed to create share batch after ${maxRetries} retries: ${lastError?.message ?? "Token collision"}`,
    "SHARE_BATCH_CREATE_FAILED",
  );
}

/**
 * Count shares (optionally by brief delivery or creator)
 *
 * @param filters - Optional filters
 * @returns Total count
 * @throws {DatabaseError} If count fails
 *
 * @example
 * ```ts
 * const total = await count();
 * const deliveryShares = await count({ briefDeliveryId: "delivery-id" });
 * const userShares = await count({ createdBy: "user-id" });
 * ```
 */
export async function count(filters?: {
  briefDeliveryId?: string;
  createdBy?: string | null;
  includeRevoked?: boolean;
  /** @deprecated Use briefDeliveryId instead */
  digestId?: string;
}): Promise<number> {
  const supabase = getSupabaseServerClient();

  let query = supabase
    .from("shares")
    .select("id", { count: "exact", head: true });

  const resolvedDeliveryId = filters?.briefDeliveryId ?? filters?.digestId;
  if (resolvedDeliveryId) {
    query = query.eq("brief_delivery_id", resolvedDeliveryId);
  }

  if (filters?.createdBy !== undefined) {
    if (filters.createdBy === null) {
      query = query.is("created_by", null);
    } else {
      query = query.eq("created_by", filters.createdBy);
    }
  }

  if (!filters?.includeRevoked) {
    query = query.is("revoked_at", null);
  }

  const { count: totalCount, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to count shares: ${error.message ?? "Unknown error"}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return totalCount ?? 0;
}
