import { AuthBrandPanel } from "./AuthBrandPanel";

interface AuthLayoutProps {
  children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* Brand panel — desktop only */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center bg-muted/30 border-r border-border/40 p-12">
        <AuthBrandPanel />
      </div>

      {/* Form panel */}
      <div className="flex w-full lg:w-1/2 flex-col justify-center items-center bg-background px-6 py-12">
        {children}
      </div>
    </div>
  );
}
