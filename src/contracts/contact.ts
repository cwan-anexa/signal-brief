import { z } from "zod";

/**
 * API Contract for Contact Form Submission
 *
 * This file defines strict Zod schemas for:
 * - Contact form validation
 * - Type inference for TypeScript
 *
 * Design decisions:
 * - All fields validated before submission to prevent spam/malformed data
 * - inquiry_type enum ensures structured categorization for routing
 * - Max lengths prevent abuse while allowing reasonable content
 */

// ============================================================================
// CONTACT FORM SCHEMA
// ============================================================================

/**
 * Inquiry type enum for contact form categorization
 * Used for routing inquiries to appropriate teams
 */
const InquiryTypeSchema = z.enum([
  "business_plan",
  "general_question",
  "feature_request",
  "other",
]);

/**
 * Contact form schema
 * Validates user contact form submissions
 */
export const ContactFormSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .max(100, "Name must be 100 characters or less"),
    email: z.string().email("Valid email required"),
    company: z
      .string()
      .max(100, "Company must be 100 characters or less")
      .optional(),
    inquiry_type: InquiryTypeSchema,
    message: z
      .string()
      .min(10, "Message must be at least 10 characters")
      .max(5000, "Message must be 5000 characters or less"),
  })
  .strict();

export type ContactFormData = z.infer<typeof ContactFormSchema>;
