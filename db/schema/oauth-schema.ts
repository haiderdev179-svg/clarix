import { pgTable, text, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { schema } from "./auth-schema";

// Tables Better Auth's MCP plugin needs: connected apps, their tokens and the user's approvals
const userId = () => text("user_id").references(() => schema.user.id, { onDelete: "cascade" });

export const oauthApplication = pgTable("oauth_application", {
  id: text("id").primaryKey(),
  name: text("name"),
  icon: text("icon"),
  metadata: text("metadata"),
  clientId: text("client_id").notNull().unique(),
  clientSecret: text("client_secret"),
  redirectUrls: text("redirect_urls").notNull(),
  type: text("type").notNull(),
  authenticationScheme: text("authentication_scheme"),
  disabled: boolean("disabled").default(false),
  userId: userId(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

const clientId = () => text("client_id").notNull().references(() => oauthApplication.clientId, { onDelete: "cascade" });

export const oauthAccessToken = pgTable("oauth_access_token", {
  id: text("id").primaryKey(),
  accessToken: text("access_token").notNull().unique(),
  refreshToken: text("refresh_token").unique(),
  accessTokenExpiresAt: timestamp("access_token_expires_at").notNull(),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  clientId: clientId(),
  userId: userId(),
  scopes: text("scopes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("oauth_access_token_user_id_idx").on(t.userId)]);

export const oauthConsent = pgTable("oauth_consent", {
  id: text("id").primaryKey(),
  clientId: clientId(),
  userId: userId(),
  scopes: text("scopes"),
  consentGiven: boolean("consent_given"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("oauth_consent_user_id_idx").on(t.userId)]);
