import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    isAdmin: boolean;
    sessionVersion: number;
  }

  interface Session {
    user: DefaultSession["user"] & {
      isAdmin: boolean;
      sessionVersion: number;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    isAdmin: boolean;
    /** Missing on tokens older than this field. */
    sessionVersion?: number;
  }
}
