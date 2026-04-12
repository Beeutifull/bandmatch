import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface PasswordResetProps {
  name: string;
  resetUrl: string;
}

export function PasswordReset({ name, resetUrl }: PasswordResetProps) {
  return (
    <EmailLayout preview="Resetovanje lozinke za BandMatch">
      <Heading style={heading}>Resetovanje lozinke</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Primili smo zahtev za resetovanje lozinke za tvoj BandMatch nalog.
        Klikni na dugme ispod da postaviš novu lozinku.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={resetUrl}>Resetuj lozinku</EmailButton>
      </Section>
      <Text style={paragraph}>
        Ako dugme ne radi, kopiraj i nalepi ovaj link u pregledač:
      </Text>
      <Text style={link}>{resetUrl}</Text>
      <Text style={warning}>
        <strong>Važno:</strong> link važi samo 1 sat. Ako nisi ti zatražio
        resetovanje, ignoriši ovu poruku — tvoja trenutna lozinka ostaje
        netaknuta.
      </Text>
    </EmailLayout>
  );
}

PasswordReset.PreviewProps = {
  name: "Marko",
  resetUrl: "https://bandmatch.rs/resetuj-lozinku/test-token",
} satisfies PasswordResetProps;

export default PasswordReset;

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

const warning = {
  backgroundColor: "#fef3c7",
  borderLeft: "3px solid #f59e0b",
  borderRadius: "6px",
  color: "#78350f",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "8px 0 0",
  padding: "12px 16px",
};
