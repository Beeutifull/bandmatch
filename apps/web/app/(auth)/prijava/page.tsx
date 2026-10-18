import { configuredOAuth } from "@/lib/oauth";
import { LoginForm } from "./login-form";

// Dinamički: podešeni OAuth ključevi se čitaju pri zahtevu, ne tokom build-a
// (Docker build ne mora da ima produkcijske tajne).
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <LoginForm oauth={configuredOAuth()} />;
}
