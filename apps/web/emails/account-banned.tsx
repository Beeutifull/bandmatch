import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface AccountBannedProps {
  name: string;
  reason: string;
  supportEmail: string;
}

export function AccountBanned({ name, reason, supportEmail }: AccountBannedProps) {
  return (
    <EmailLayout preview="Tvoj BandMatch nalog je banovan">
      <Heading style={heading}>Nalog je banovan</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Tvoj BandMatch nalog je suspendovan od strane administracije.
      </Text>
      <Section style={reasonBox}>
        <Text style={reasonLabel}>Razlog:</Text>
        <Text style={reasonText}>{reason}</Text>
      </Section>
      <Text style={paragraph}>
        Ako misliš da je greška, odgovori na ovaj email ili nas kontaktiraj na{" "}
        <a href={`mailto:${supportEmail}`} style={link}>{supportEmail}</a>.
      </Text>
      <Text style={paragraph}>— BandMatch tim</Text>
    </EmailLayout>
  );
}

AccountBanned.PreviewProps = {
  name: "Marko",
  reason: "Spam u porukama više korisnika",
  supportEmail: "support@bandmatch.app",
} satisfies AccountBannedProps;

export default AccountBanned;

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

const reasonBox = {
  backgroundColor: "#fef2f2",
  borderLeft: "3px solid #dc2626",
  borderRadius: "6px",
  padding: "12px 16px",
  margin: "16px 0",
};

const reasonLabel = {
  color: "#7f1d1d",
  fontSize: "12px",
  fontWeight: "600",
  margin: "0 0 4px",
  textTransform: "uppercase" as const,
  letterSpacing: "0.05em",
};

const reasonText = {
  color: "#7f1d1d",
  fontSize: "14px",
  lineHeight: "1.5",
  margin: "0",
};

const link = {
  color: "#7c3aed",
  textDecoration: "underline",
};
