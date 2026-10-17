import { configuredOAuth } from "@/lib/oauth";
import { RegisterForm } from "./register-form";

// Dinamički: podešeni OAuth ključevi se čitaju pri zahtevu, ne tokom build-a
// (Docker build ne mora da ima produkcijske tajne).
export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return <RegisterForm oauth={configuredOAuth()} />;
}
