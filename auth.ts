import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { sql } from "@/app/lib/db";
import { verifyPassword } from "@/app/lib/auth";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,

  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },

      async authorize(credentials) {
        const email = credentials?.email?.toString();
        const password = credentials?.password?.toString();

        if (!email || !password) {
          return null;
        }

        const users = await sql`
          SELECT
            id,
            name,
            email,
            role,
            password_hash
          FROM users
          WHERE email = ${email}
          LIMIT 1
        `;

        const user = users[0];

        if (!user || !user.password_hash) {
          return null;
        }

        const validPassword = await verifyPassword(
          password,
          user.password_hash
        );

        if (!validPassword) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }

      return session;
    },
  },
});