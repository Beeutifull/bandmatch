import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      /** Super admin: moderacija, analitika, pravljenje škola. */
      isAdmin: boolean;
      /** Osoblje škole: upravlja kodovima i polaznicima samo ove škole. */
      staffSchoolId: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    isAdmin: boolean;
    staffSchoolId: string | null;
    tokenVersion: number;
  }
}
