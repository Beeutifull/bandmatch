import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface VerifyEmailProps {
  name: string;
  verifyUrl: string;
}

export function VerifyEmail({ name, verifyUrl }: VerifyEmailProps) {
  return (
    <EmailLayout preview="Potvrdi svoju email adresu za BandMatch">
      <Heading style={heading}>Dobrodošao na BandMatch, {name}!</Heading>
      <Text style={paragraph}>
        Da završiš registraciju i aktiviraš nalog, potvrdi svoju email adresu
        klikom na dugme ispod.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={verifyUrl}>Potvrdi email</EmailButton>
      </Section>
      <Text style={paragraph}>
        Ako dugme ne radi, kopiraj i nalepi ovaj link u pregledač:
      </Text>
      <Text style={link}>{verifyUrl}</Text>
      <Text style={hint}>
        Link važi 24 sata. Ako se nisi registrovao na BandMatch, ignoriši ovu
        poruku.
      </Text>
    </EmailLayout>
  );
}

VerifyEmail.PreviewProps = {
  name: "Marko",
  verifyUrl: "https://bandmatch.rs/verifikuj-email/test-token",
} satisfies VerifyEmailProps;

export default VerifyEmail;

const heading = {
  color: "#111827",
  fontSize: "22px",
  fontWeight: "700",
  lineHeight: "1.3",
  margin: "0 0 16px",
};

const paragraph = {
  color: "#374151",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 16px",
};

const buttonWrap = {
  margin: "24px 0",
  textAlign: "center" as const,
};

const link = {
  color: "#7c3aed",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0 0 24px",
  wordBreak: "break-all" as const,
};

const hint = {
  color: "#6b7280",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0",
};
