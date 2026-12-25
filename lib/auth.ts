import { betterAuth } from "better-auth";
import { mcp } from "better-auth/plugins";
import { createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db"; //drizzle instance
import { schema } from "@/db/schema/auth-schema";
import { oauthApplication, oauthAccessToken, oauthConsent } from "@/db/schema/oauth-schema";
import { polar, checkout, portal, usage } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk"; 

//Polar Instance for payment gateway
export const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN,
  // Use 'sandbox' if you're using the Polar Sandbox environment
  // Remember that access tokens, products, etc. are completely separated between environments.
  // Access tokens obtained in Production are for instance not usable in the Sandbox environment.
  server: 'sandbox'   //todo: move this to .env or config file
}); 

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...schema, oauthApplication, oauthAccessToken, oauthConsent },
  }),

  hooks: {
    // Always ask the user before giving another app access. Without this the MCP
    // plugin hands out access to any registered app as soon as a signed-in user opens its link.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/mcp/authorize") {
        return { context: { query: { ...ctx.query, prompt: "consent" } } };
      }
    }),
  },

  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      prompt: "select_account consent",
      accessType: "offline",
    },

    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },

  plugins: [
    // lets apps like Claude sign users in with OAuth and call /api/mcp
    mcp({
      loginPage: "/auth/signin",
      resource: `${process.env.BETTER_AUTH_URL}/api/mcp`,
      oidcConfig: {
        loginPage: "/auth/signin",
        consentPage: "/consent",
        requirePKCE: true,
      },
    }),
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            {
              productId: "340e039e-c143-4552-921f-958b94a3dcce", // ID of Product from Polar Dashboard
              slug: "Pro" // Custom slug for easy reference in Checkout URL, e.g. /checkout/pro
            } //10:10
          ],
          successUrl: "/success?checkout_id={CHECKOUT_ID}",
          authenticatedUsersOnly: true 
        }),
        portal(),
        usage(), 
      ],
        }) 
  ]
});
