import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { setOnboardingCookie } from "@/lib/routing";
import {
  UserProfileSchema,
  UpdateUserProfileRequestSchema,
} from "@/contracts/user-profile";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

/**
 * GET /api/profile
 *
 * Returns current user's profile context (industry, role, company size).
 * Used by ProfileSection to pre-fill dropdowns.
 */
export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: request.method,
      userId,
    });

    const supabase = await createServerClient();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(
        "industry, role, company_size, primary_market, has_completed_onboarding, first_brief_used",
      )
      .eq("user_id", userId)
      .single();

    if (profileError) {
      log.error(profileError, {}, "profile_fetch_failed");
      return NextResponse.json(
        { error: "Failed to fetch profile" },
        { status: 500 },
      );
    }

    // Transform database fields to camelCase
    const response = {
      industry: profile?.industry ?? null,
      role: profile?.role ?? null,
      companySize: profile?.company_size ?? null,
      primaryMarket: profile?.primary_market ?? null,
      hasCompletedOnboarding: profile?.has_completed_onboarding ?? false,
      firstBriefUsed: profile?.first_brief_used ?? false,
    };

    // Validate response
    const validated = UserProfileSchema.safeParse(response);
    if (!validated.success) {
      log.error(validated.error, {}, "profile_validation_failed");
      return NextResponse.json(
        { error: "Invalid profile data" },
        { status: 500 },
      );
    }

    return NextResponse.json(validated.data);
  } catch (error) {
    log.error(error, {}, "profile_get_failed");
    captureException(error, { context: "profile-get" });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/profile
 *
 * Updates user's profile context fields.
 * Auto-saves from ProfileSection dropdowns.
 */
export async function PATCH(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: request.method,
      userId,
    });

    const supabase = await createServerClient();

    const body = await request.json();

    // Validate request body
    const validated = UpdateUserProfileRequestSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid request", details: validated.error.format() },
        { status: 400 },
      );
    }

    // Transform camelCase to snake_case for database
    const updates: Record<string, string | boolean | null> = {};
    if (validated.data.industry !== undefined) {
      updates.industry = validated.data.industry;
    }
    if (validated.data.role !== undefined) {
      updates.role = validated.data.role;
    }
    if (validated.data.companySize !== undefined) {
      updates.company_size = validated.data.companySize;
    }
    if (validated.data.primaryMarket !== undefined) {
      updates.primary_market = validated.data.primaryMarket;
    }
    if (validated.data.hasCompletedOnboarding !== undefined) {
      updates.has_completed_onboarding = validated.data.hasCompletedOnboarding;
    }

    // Upsert profile (create if doesn't exist, update if exists)
    const { data: updatedProfile, error: updateError } = await supabase
      .from("profiles")
      .upsert(
        { user_id: userId, ...updates },
        { onConflict: "user_id", ignoreDuplicates: false },
      )
      .select(
        "industry, role, company_size, primary_market, has_completed_onboarding, first_brief_used",
      )
      .single();

    if (updateError) {
      log.error(updateError, {}, "profile_update_failed");
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 },
      );
    }

    // Transform response to camelCase
    const response = {
      industry: updatedProfile?.industry ?? null,
      role: updatedProfile?.role ?? null,
      companySize: updatedProfile?.company_size ?? null,
      primaryMarket: updatedProfile?.primary_market ?? null,
      hasCompletedOnboarding: updatedProfile?.has_completed_onboarding ?? false,
      firstBriefUsed: updatedProfile?.first_brief_used ?? false,
    };

    const jsonResponse = NextResponse.json(response);

    // Set onboarding-complete cookie when onboarding is marked complete
    if (validated.data.hasCompletedOnboarding) {
      setOnboardingCookie(jsonResponse);
    }

    return jsonResponse;
  } catch (error) {
    log.error(error, {}, "profile_patch_failed");
    captureException(error, { context: "profile-patch" });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
