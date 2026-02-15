/**
 * Contact Form Contract Tests
 * Tests for ContactFormSchema validation
 */

import { describe, it, expect } from "@jest/globals";
import { ContactFormSchema, type ContactFormData } from "../contact";

describe("Contact Form Contracts", () => {
  describe("ContactFormSchema", () => {
    const validContactForm: ContactFormData = {
      name: "John Doe",
      email: "john.doe@example.com",
      company: "Acme Corp",
      inquiry_type: "business_plan",
      message: "I'm interested in learning more about your business plan options.",
    };

    it("validates a complete contact form with all fields", () => {
      const result = ContactFormSchema.safeParse(validContactForm);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validContactForm);
      }
    });

    describe("name validation", () => {
      it("requires name field (rejects empty string)", () => {
        const withoutName = {
          ...validContactForm,
          name: "",
        };
        const result = ContactFormSchema.safeParse(withoutName);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe("Name is required");
        }
      });

      it("requires name field (rejects undefined)", () => {
        const { name, ...withoutName } = validContactForm;
        const result = ContactFormSchema.safeParse(withoutName);
        expect(result.success).toBe(false);
      });

      it("rejects name longer than 100 characters", () => {
        const longName = "A".repeat(101);
        const withLongName = {
          ...validContactForm,
          name: longName,
        };
        const result = ContactFormSchema.safeParse(withLongName);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            "Name must be 100 characters or less"
          );
        }
      });

      it("accepts name with exactly 100 characters", () => {
        const maxLengthName = "A".repeat(100);
        const withMaxName = {
          ...validContactForm,
          name: maxLengthName,
        };
        const result = ContactFormSchema.safeParse(withMaxName);
        expect(result.success).toBe(true);
      });

      it("accepts name with 1 character", () => {
        const minName = {
          ...validContactForm,
          name: "A",
        };
        const result = ContactFormSchema.safeParse(minName);
        expect(result.success).toBe(true);
      });
    });

    describe("email validation", () => {
      it("requires valid email format", () => {
        const invalidEmails = [
          "not-an-email",
          "missing@domain",
          "@nodomain.com",
          "no-at-sign.com",
          "multiple@@at.com",
          "",
        ];

        invalidEmails.forEach((invalidEmail) => {
          const withInvalidEmail = {
            ...validContactForm,
            email: invalidEmail,
          };
          const result = ContactFormSchema.safeParse(withInvalidEmail);
          expect(result.success).toBe(false);
          if (!result.success) {
            expect(result.error.issues[0].message).toBe("Valid email required");
          }
        });
      });

      it("accepts valid email formats", () => {
        const validEmails = [
          "user@example.com",
          "user.name@example.com",
          "user+tag@example.co.uk",
          "user123@subdomain.example.com",
        ];

        validEmails.forEach((validEmail) => {
          const withValidEmail = {
            ...validContactForm,
            email: validEmail,
          };
          const result = ContactFormSchema.safeParse(withValidEmail);
          expect(result.success).toBe(true);
        });
      });

      it("requires email field (rejects undefined)", () => {
        const { email, ...withoutEmail } = validContactForm;
        const result = ContactFormSchema.safeParse(withoutEmail);
        expect(result.success).toBe(false);
      });
    });

    describe("company validation", () => {
      it("allows company to be optional (missing field)", () => {
        const { company, ...withoutCompany } = validContactForm;
        const result = ContactFormSchema.safeParse(withoutCompany);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.company).toBeUndefined();
        }
      });

      it("allows company to be optional (undefined value)", () => {
        const withUndefinedCompany = {
          ...validContactForm,
          company: undefined,
        };
        const result = ContactFormSchema.safeParse(withUndefinedCompany);
        expect(result.success).toBe(true);
      });

      it("rejects company longer than 100 characters", () => {
        const longCompany = "A".repeat(101);
        const withLongCompany = {
          ...validContactForm,
          company: longCompany,
        };
        const result = ContactFormSchema.safeParse(withLongCompany);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            "Company must be 100 characters or less"
          );
        }
      });

      it("accepts company with exactly 100 characters", () => {
        const maxLengthCompany = "A".repeat(100);
        const withMaxCompany = {
          ...validContactForm,
          company: maxLengthCompany,
        };
        const result = ContactFormSchema.safeParse(withMaxCompany);
        expect(result.success).toBe(true);
      });

      it("accepts empty string for company", () => {
        const withEmptyCompany = {
          ...validContactForm,
          company: "",
        };
        const result = ContactFormSchema.safeParse(withEmptyCompany);
        expect(result.success).toBe(true);
      });
    });

    describe("inquiry_type validation", () => {
      it("accepts all valid inquiry types", () => {
        const validInquiryTypes = [
          "business_plan",
          "general_question",
          "feature_request",
          "other",
        ] as const;

        validInquiryTypes.forEach((inquiry_type) => {
          const withInquiryType = {
            ...validContactForm,
            inquiry_type,
          };
          const result = ContactFormSchema.safeParse(withInquiryType);
          expect(result.success).toBe(true);
        });
      });

      it("rejects invalid inquiry type values", () => {
        const invalidInquiryTypes = [
          "support",
          "complaint",
          "feedback",
          "bug_report",
          "",
          "BUSINESS_PLAN", // case sensitive
        ];

        invalidInquiryTypes.forEach((inquiry_type) => {
          const withInvalidType = {
            ...validContactForm,
            inquiry_type,
          };
          const result = ContactFormSchema.safeParse(withInvalidType);
          expect(result.success).toBe(false);
        });
      });

      it("requires inquiry_type field (rejects undefined)", () => {
        const { inquiry_type, ...withoutInquiryType } = validContactForm;
        const result = ContactFormSchema.safeParse(withoutInquiryType);
        expect(result.success).toBe(false);
      });
    });

    describe("message validation", () => {
      it("requires minimum 10 characters", () => {
        const shortMessages = ["Short", "Hello", "123456789"]; // 9 chars

        shortMessages.forEach((message) => {
          const withShortMessage = {
            ...validContactForm,
            message,
          };
          const result = ContactFormSchema.safeParse(withShortMessage);
          expect(result.success).toBe(false);
          if (!result.success) {
            expect(result.error.issues[0].message).toBe(
              "Message must be at least 10 characters"
            );
          }
        });
      });

      it("accepts message with exactly 10 characters", () => {
        const minMessage = {
          ...validContactForm,
          message: "1234567890", // exactly 10 chars
        };
        const result = ContactFormSchema.safeParse(minMessage);
        expect(result.success).toBe(true);
      });

      it("rejects message longer than 5000 characters", () => {
        const longMessage = "A".repeat(5001);
        const withLongMessage = {
          ...validContactForm,
          message: longMessage,
        };
        const result = ContactFormSchema.safeParse(withLongMessage);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            "Message must be 5000 characters or less"
          );
        }
      });

      it("accepts message with exactly 5000 characters", () => {
        const maxMessage = "A".repeat(5000);
        const withMaxMessage = {
          ...validContactForm,
          message: maxMessage,
        };
        const result = ContactFormSchema.safeParse(withMaxMessage);
        expect(result.success).toBe(true);
      });

      it("requires message field (rejects empty string)", () => {
        const withEmptyMessage = {
          ...validContactForm,
          message: "",
        };
        const result = ContactFormSchema.safeParse(withEmptyMessage);
        expect(result.success).toBe(false);
      });

      it("requires message field (rejects undefined)", () => {
        const { message, ...withoutMessage } = validContactForm;
        const result = ContactFormSchema.safeParse(withoutMessage);
        expect(result.success).toBe(false);
      });
    });

    describe("strict mode validation", () => {
      it("rejects extra fields not in schema", () => {
        const withExtraField = {
          ...validContactForm,
          extraField: "should not be here",
          anotherExtra: 123,
        };
        const result = ContactFormSchema.safeParse(withExtraField);
        expect(result.success).toBe(false);
      });

      it("rejects form with single extra field", () => {
        const withExtraField = {
          ...validContactForm,
          phoneNumber: "+1234567890",
        };
        const result = ContactFormSchema.safeParse(withExtraField);
        expect(result.success).toBe(false);
      });
    });

    describe("edge cases", () => {
      it("handles whitespace-only name", () => {
        const withWhitespaceName = {
          ...validContactForm,
          name: "   ",
        };
        const result = ContactFormSchema.safeParse(withWhitespaceName);
        // Zod's .min(1) passes for whitespace strings
        // This is expected behavior - trimming should happen at application level
        expect(result.success).toBe(true);
      });

      it("handles special characters in name", () => {
        const withSpecialChars = {
          ...validContactForm,
          name: "John O'Brien-Smith Jr.",
        };
        const result = ContactFormSchema.safeParse(withSpecialChars);
        expect(result.success).toBe(true);
      });

      it("handles unicode characters in message", () => {
        const withUnicode = {
          ...validContactForm,
          message: "Hello! 你好! مرحبا! This is a valid message with unicode.",
        };
        const result = ContactFormSchema.safeParse(withUnicode);
        expect(result.success).toBe(true);
      });

      it("handles newlines in message", () => {
        const withNewlines = {
          ...validContactForm,
          message: "First line\nSecond line\nThird line with enough content.",
        };
        const result = ContactFormSchema.safeParse(withNewlines);
        expect(result.success).toBe(true);
      });
    });
  });
});
