export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 bg-gradient-to-br from-background via-background to-secondary/30">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
