import { createServerClient } from "@/lib/supabase/server";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { Footer } from "@/components/marketing/Footer";
import { PreviewToolbar } from "@/components/preview/PreviewToolbar";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Get current user authentication state
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div data-testid="marketing-layout" className="flex min-h-screen flex-col">
      <MarketingHeader isAuthenticated={!!user} />
      <main className="flex-1">{children}</main>
      <Footer />
      {process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_ENABLE_PREVIEW === "true" && (
          <PreviewToolbar />
        )}
    </div>
  );
}
