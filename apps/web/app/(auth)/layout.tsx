import { PublicHeader } from "@/components/layout/public-header";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader showAuthButtons={false} />
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 bg-gradient-to-br from-background via-background to-secondary/30">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </>
  );
}
