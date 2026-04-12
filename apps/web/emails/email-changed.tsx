import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface EmailChangedProps {
  name: string;
  newEmail: string;
}

export function EmailChanged({ name, newEmail }: EmailChangedProps) {
  return (
    <EmailLayout preview="Email adresa na BandMatch nalogu je promenjena">
      <Heading style={heading}>Email adresa je promenjena</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Email adresa na tvom BandMatch nalogu je promenjena na:
      </Text>
      <Text style={emailDisplay}>{newEmail}</Text>
      <Section style={warningBox}>
        <Text style={warningText}>
          <strong>Ako nisi ti napravio ovu izmenu,</strong> kontaktiraj nas
          odmah — tvoj nalog je možda kompromitovan.
        </Text>
      </Section>
    </EmailLayout>
  );
}

EmailChanged.PreviewProps = {
  name: "Marko",
  newEmail: "novi@example.com",
} satisfies EmailChangedProps;

export default EmailChanged;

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

const emailDisplay = {
  backgroundColor: "#f3f4f6",
  borderRadius: "6px",
  color: "#111827",
  fontFamily: "monospace",
  fontSize: "14px",
  padding: "10px 14px",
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
