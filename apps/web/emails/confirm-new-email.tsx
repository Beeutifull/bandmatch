import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface ConfirmNewEmailProps {
  name: string;
  confirmUrl: string;
}

export function ConfirmNewEmail({ name, confirmUrl }: ConfirmNewEmailProps) {
  return (
    <EmailLayout preview="Potvrdi novu email adresu za BandMatch">
      <Heading style={heading}>Potvrdi novu email adresu</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Zatražio si promenu email adrese na svom BandMatch nalogu. Klikni na
        dugme ispod da potvrdiš novu adresu.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={confirmUrl}>Potvrdi novi email</EmailButton>
      </Section>
      <Text style={paragraph}>Ako dugme ne radi, kopiraj ovaj link:</Text>
      <Text style={link}>{confirmUrl}</Text>
      <Text style={hint}>
        Link važi 24 sata. Stara adresa ostaje aktivna dok ne potvrdiš novu.
      </Text>
    </EmailLayout>
  );
}

ConfirmNewEmail.PreviewProps = {
  name: "Marko",
  confirmUrl: "https://bandmatch.rs/potvrdi-novi-email/test-token",
} satisfies ConfirmNewEmailProps;

export default ConfirmNewEmail;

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
