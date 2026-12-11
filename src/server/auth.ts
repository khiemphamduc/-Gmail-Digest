import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

const DEMO_ADMIN_EMAIL =
  process.env.ADMIN_DEMO_EMAIL ?? "admin@otphub.local";
const DEMO_ADMIN_PASSWORD =
  process.env.ADMIN_DEMO_PASSWORD ?? "admin123";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret:
    process.env.AUTH_SECRET ??
    "gmail-otp-hub-dev-secret-change-in-production-2026",
  trustHost: true,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (
          email === DEMO_ADMIN_EMAIL.toLowerCase() &&
          password === DEMO_ADMIN_PASSWORD
        ) {
          return {
            id: "admin-1",
            name: "OTP Hub Admin",
            email: DEMO_ADMIN_EMAIL,
          };
        }
        return null;
      },
    }),
  ],
});
