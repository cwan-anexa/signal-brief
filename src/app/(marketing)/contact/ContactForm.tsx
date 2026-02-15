"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ContactFormSchema, type ContactFormData } from "@/contracts/contact";

interface ContactFormProps {
  userEmail?: string;
}

export function ContactForm({ userEmail }: ContactFormProps) {
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");

  // Initialize inquiry_type based on URL parameter
  const initialInquiryType =
    typeParam === "business" ? "business_plan" : "general_question";

  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: userEmail || "",
    company: "",
    inquiry_type: initialInquiryType,
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // ✅ Validate client-side first
    const validation = ContactFormSchema.safeParse(formData);
    if (!validation.success) {
      setError(validation.error.errors[0].message);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to send message");
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send message"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    field: keyof ContactFormData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Type guard for inquiry_type
  const isInquiryType = (value: string): value is ContactFormData["inquiry_type"] => {
    return ["business_plan", "general_question", "feature_request", "other"].includes(value);
  };

  if (loading) {
    return (
      <div
        data-testid="contact-form-loading"
        className="flex items-center justify-center py-12"
      >
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
          <p className="mt-4 text-sm text-muted-foreground">Sending...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div data-testid="contact-form-success" className="text-center py-12">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold">Message sent</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Check your inbox at {formData.email}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          Or email us directly at{" "}
          <a
            href="mailto:support@anexalabs.ai"
            className="text-primary hover:underline"
          >
            support@anexalabs.ai
          </a>
        </p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Get in Touch</CardTitle>
        <CardDescription>We&apos;d love to hear from you</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit}
          data-testid="contact-form-loaded"
          className="space-y-6"
        >
          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {error}
                <br />
                <a
                  href="mailto:support@anexalabs.ai"
                  className="underline hover:no-underline"
                >
                  Or email us directly at support@anexalabs.ai
                </a>
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company">Company</Label>
            <Input
              id="company"
              name="company"
              type="text"
              value={formData.company}
              onChange={(e) => handleChange("company", e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label>Inquiry type</Label>
            <RadioGroup
              value={formData.inquiry_type}
              onValueChange={(value) => {
                if (isInquiryType(value)) {
                  handleChange("inquiry_type", value);
                }
              }}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="business_plan" id="business_plan" />
                <Label htmlFor="business_plan" className="font-normal">
                  Business plan inquiry
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem
                  value="general_question"
                  id="general_question"
                />
                <Label htmlFor="general_question" className="font-normal">
                  General question
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="feature_request" id="feature_request" />
                <Label htmlFor="feature_request" className="font-normal">
                  Feature request
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="other" id="other" />
                <Label htmlFor="other" className="font-normal">
                  Other
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">
              Message <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="message"
              name="message"
              required
              value={formData.message}
              onChange={(e) => handleChange("message", e.target.value)}
              minLength={10}
              maxLength={5000}
              rows={6}
            />
          </div>

          <Button type="submit" className="w-full">
            {loading ? "Sending..." : "Send message"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Or email us directly at{" "}
            <a
              href="mailto:support@anexalabs.ai"
              className="text-primary hover:underline"
            >
              support@anexalabs.ai
            </a>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
