import { Heading, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface AccountUnbannedProps {
  name: string;
}

export function AccountUnbanned({ name }: AccountUnbannedProps) {
  return (
    <EmailLayout preview="Tvoj BandMatch nalog je vraćen">
      <Heading style={heading}>Nalog je vraćen</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Tvoj BandMatch nalog je ponovo aktivan. Možeš se prijaviti i nastaviti gde si stao.
      </Text>
      <Text style={paragraph}>— BandMatch tim</Text>
    </EmailLayout>
  );
}

AccountUnbanned.PreviewProps = { name: "Marko" } satisfies AccountUnbannedProps;

export default AccountUnbanned;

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
