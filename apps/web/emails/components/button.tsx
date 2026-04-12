import { Button } from "@react-email/components";

interface EmailButtonProps {
  href: string;
  children: string;
}

export function EmailButton({ href, children }: EmailButtonProps) {
  return (
    <Button href={href} style={style}>
      {children}
    </Button>
  );
}

const style = {
  backgroundColor: "#9d44cc",
  borderRadius: "12px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "15px",
  fontWeight: "600",
  padding: "14px 28px",
  textAlign: "center" as const,
  textDecoration: "none",
};
