import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface PasswordChangedProps {
  name: string;
}

export function PasswordChanged({ name }: PasswordChangedProps) {
  return (
    <EmailLayout preview="Tvoja BandMatch lozinka je promenjena">
      <Heading style={heading}>Lozinka je promenjena</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Obaveštavamo te da je lozinka za tvoj BandMatch nalog upravo promenjena.
      </Text>
      <Section style={warningBox}>
        <Text style={warningText}>
          <strong>Ako nisi ti napravio ovu izmenu,</strong> odmah zatraži resetovanje lozinke sa
          strane za prijavu i kontaktiraj nas.
        </Text>
      </Section>
    </EmailLayout>
  );
}

PasswordChanged.PreviewProps = { name: "Marko" } satisfies PasswordChangedProps;

export default PasswordChanged;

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

const warningBox = {
  backgroundColor: "#fef3c7",
  borderLeft: "3px solid #f59e0b",
  borderRadius: "6px",
  padding: "12px 16px",
  margin: "16px 0 0",
};

const warningText = {
  color: "#78350f",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0",
};
