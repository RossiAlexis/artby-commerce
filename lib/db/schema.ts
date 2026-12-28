import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  real,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import type { CoverFade } from "../cover-fade";
import type { Framing } from "../cover-framing";
import type { AdapterAccountType } from "next-auth/adapters";

export const healthChecks = pgTable("health_checks", {
  id: serial("id").primaryKey(),
  checkedAt: timestamp("checked_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const artworks = pgTable("artworks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  width: doublePrecision("width").notNull(),
  height: doublePrecision("height").notNull(),
  dimensionUnit: text("dimension_unit").notNull().default("cm"),
  weightKg: doublePrecision("weight_kg"),
  medium: text("medium").notNull(),
  year: smallint("year").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull().default("USD"),
  sold: boolean("sold").notNull().default(false),
  visible: boolean("visible").notNull().default(true),
  featured: boolean("featured").notNull().default(false),
  featuredAt: timestamp("featured_at", { withTimezone: true }),
  // Transient hold created by adding this Artwork to a Cart (see
  // ADR-0003) — checked/cleaned up on read rather than via a scheduled job.
  // Distinct from `sold`, which is final.
  reservedUntil: timestamp("reserved_until", { withTimezone: true }),
  reservedByCartId: text("reserved_by_cart_id").references(() => carts.id, {
    onDelete: "set null",
  }),
});

export const artworkPhotos = pgTable("artwork_photos", {
  id: serial("id").primaryKey(),
  artworkId: integer("artwork_id")
    .notNull()
    .references(() => artworks.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: smallint("position").notNull(),
});

export const artworksRelations = relations(artworks, ({ many }) => ({
  photos: many(artworkPhotos),
}));

export const artworkPhotosRelations = relations(artworkPhotos, ({ one }) => ({
  artwork: one(artworks, {
    fields: [artworkPhotos.artworkId],
    references: [artworks.id],
  }),
}));

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  coverImageUrl: text("cover_image_url").notNull(),
  // How the hero frames the cover on computers and on phones (see
  // lib/cover-framing.ts).
  coverFocusX: real("cover_focus_x").notNull().default(50),
  coverFocusY: real("cover_focus_y").notNull().default(50),
  coverZoom: real("cover_zoom").notNull().default(1),
  coverMobileFocusX: real("cover_mobile_focus_x").notNull().default(50),
  coverMobileFocusY: real("cover_mobile_focus_y").notNull().default(50),
  coverMobileZoom: real("cover_mobile_zoom").notNull().default(1),
  // Worked out from the photo when it is framed. Null means not
  // measured yet, which shows the full fade so the text stays readable.
  coverFade: jsonb("cover_fade").$type<CoverFade>(),
  heroTagline: text("hero_tagline").notNull(),
  // Shown in the site's top announcement bar. Nullable — the bar is hidden
  // entirely when unset, unlike the other homepage copy fields.
  announcementBar: text("announcement_bar"),
  aboutImageUrl: text("about_image_url").notNull(),
  aboutFraming: jsonb("about_framing")
    .$type<Framing>()
    .notNull()
    .default({ x: 50, y: 0, zoom: 1 }),
  aboutTitle: text("about_title").notNull(),
  aboutDescription: text("about_description").notNull(),
  // Shown on the order-confirmation page after checkout. Nullable — no
  // message is shown when unset.
  postPurchaseMessage: text("post_purchase_message"),
  socialLinks: jsonb("social_links").$type<Record<string, string>>().notNull(),
  contactInfo: jsonb("contact_info").$type<Record<string, string>>().notNull(),
  // Inbox for new-order notifications and the contact form. Null falls
  // back to ADMIN_EMAIL so an unset Ajustes field keeps the env recipient.
  notificationEmail: text("notification_email"),
  // Where artworks ship from. Checkout shows this as policy copy; there is
  // still no carrier-rate calculation.
  shippingOrigin: text("shipping_origin").notNull().default("Ontario, Canadá"),
  shippingInsuranceIncluded: boolean("shipping_insurance_included")
    .notNull()
    .default(true),
  freeShippingOver500: boolean("free_shipping_over_500")
    .notNull()
    .default(false),
  // "es" | "en". Storefront copy stays Spanish; the header marks this one.
  primaryLanguage: text("primary_language").notNull().default("es"),
});

// Auth.js's standard adapter schema (users/accounts/sessions/verification
// tokens) — column names/types follow the Drizzle adapter's contract
// (https://authjs.dev/getting-started/adapters/drizzle), so `id` is a
// text/uuid PK rather than this file's usual `serial`.
export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  image: text("image"),
  // Only set for Credentials accounts — null for Google-only accounts.
  passwordHash: text("password_hash"),
  // The single admin identity is distinguished from Customer accounts by
  // this flag rather than a role/permissions system (see CONTEXT.md).
  isAdmin: boolean("is_admin").notNull().default(false),
  // Raised on every password change. An admin session signed in under an
  // older version is no longer accepted (see lib/auth/require-admin.ts).
  sessionVersion: integer("session_version").notNull().default(0),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ],
);

export const carts = pgTable("carts", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  // Null for a guest Cart — set when the Customer is signed in.
  customerId: text("customer_id").references(() => users.id, {
    onDelete: "cascade",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: serial("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    artworkId: integer("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (cartItem) => [unique().on(cartItem.cartId, cartItem.artworkId)],
);

export const cartsRelations = relations(carts, ({ many }) => ({
  items: many(cartItems),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, {
    fields: [cartItems.cartId],
    references: [carts.id],
  }),
  artwork: one(artworks, {
    fields: [cartItems.artworkId],
    references: [artworks.id],
  }),
}));

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  // Null for a guest Order — set when the Customer was signed in at
  // checkout, so they can later see it in their own Order history.
  customerId: text("customer_id").references(() => users.id, {
    onDelete: "set null",
  }),
  // Defaults to "" only to backfill the handful of pre-existing Orders from
  // before shipping collection existed — checkoutCart always provides a
  // real value going forward.
  shippingCity: text("shipping_city").notNull().default(""),
  shippingCountry: text("shipping_country").notNull().default(""),
  shippingAddress: text("shipping_address").notNull().default(""),
  isGift: boolean("is_gift").notNull().default(false),
  // Only set when isGift is true.
  giftRecipientName: text("gift_recipient_name"),
  giftMessage: text("gift_message"),
  totalCents: integer("total_cents").notNull(),
  currency: text("currency").notNull().default("USD"),
  // "paid" -> "shipped" -> "delivered", advanced one step at a time from the
  // admin Pedidos list/detail views.
  status: text("status", { enum: ["paid", "shipped", "delivered"] })
    .notNull()
    .default("paid"),
  // Only offered once status is "delivered" — keeps the active list short
  // while preserving history (see admin Pedidos empty-state copy).
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  // References, not cascades from, the Artwork — an Order is final and must
  // keep its own record even if the Artwork is later edited or removed.
  artworkId: integer("artwork_id")
    .notNull()
    .references(() => artworks.id),
  // Snapshot of the Artwork's price at purchase time, independent of any
  // later admin edit to artworks.priceCents.
  priceCents: integer("price_cents").notNull(),
});

export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  customer: one(users, {
    fields: [orders.customerId],
    references: [users.id],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  artwork: one(artworks, {
    fields: [orderItems.artworkId],
    references: [artworks.id],
  }),
}));

// An email address submitted through the homepage's "lista VIP" signup, for
// future outreach about new Artworks. Just a stored email + timestamp — no
// account, no relation to Customer (see CONTEXT.md's Subscriber entry).
export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
