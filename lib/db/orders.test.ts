import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resend } from "@/lib/email/client";
import { addToCart, getCart } from "./cart";
import { db } from "./client";
import { EmptyCartError, ReservationExpiredError } from "./order-errors";
import { checkoutCart, getOrderById, getOrdersByCustomer } from "./orders";
import { artworks, carts, orderItems, orders, users } from "./schema";

const sendMock = vi.mocked(resend.emails.send);

async function insertArtwork(
  overrides: Partial<typeof artworks.$inferInsert> = {},
) {
  const [artwork] = await db
    .insert(artworks)
    .values({
      title: "Untitled",
      description: "A painting.",
      width: 40,
      height: 40,
      medium: "Acrylic on canvas",
      year: 2024,
      priceCents: 45_000,
      ...overrides,
    })
    .returning();
  return artwork;
}

async function insertCart() {
  const [cart] = await db.insert(carts).values({}).returning();
  return cart;
}

async function getArtworkRow(id: number) {
  const [row] = await db.select().from(artworks).where(eq(artworks.id, id));
  return row;
}

function uniqueEmail() {
  return `${crypto.randomUUID()}@example.com`;
}

async function insertCustomer() {
  const [user] = await db
    .insert(users)
    .values({ email: uniqueEmail() })
    .returning();
  return user;
}

async function insertOrder(
  overrides: Partial<typeof orders.$inferInsert> = {},
) {
  const [order] = await db
    .insert(orders)
    .values({
      customerName: "Jane Doe",
      customerEmail: uniqueEmail(),
      totalCents: 10_000,
      currency: "USD",
      ...overrides,
    })
    .returning();
  return order;
}

// checkoutCart's confirmation/notification emails go through a mocked
// Resend client (test/setup/mock-email.ts) that never touches the network —
// checkoutCart must still be reachable from a guest with no real inbox, and
// a valid RESEND_API_KEY must never cause these tests to email the real
// ADMIN_EMAIL address or burn Resend's send quota.
const GUEST = {
  customerName: "Jane Doe",
  customerEmail: "delivered@resend.dev",
  shippingCity: "Springfield",
  shippingCountry: "USA",
  shippingAddress: "123 Main St",
  isGift: false,
};

describe("checkoutCart", () => {
  beforeEach(() => {
    sendMock.mockClear();
  });

  it("completes an Order covering every reserved Artwork, flips them to Sold, and clears the Cart", async () => {
    const first = await insertArtwork({ title: "First", priceCents: 10_000 });
    const second = await insertArtwork({
      title: "Second",
      priceCents: 25_000,
    });
    const cart = await insertCart();
    await addToCart(cart.id, first.id);
    await addToCart(cart.id, second.id);

    const order = await checkoutCart({ cartId: cart.id, ...GUEST });

    expect(order.customerName).toBe(GUEST.customerName);
    expect(order.customerEmail).toBe(GUEST.customerEmail);
    expect(order.totalCents).toBe(35_000);
    expect(order.items.map((item) => item.id).sort()).toEqual(
      [first.id, second.id].sort(),
    );

    for (const artwork of [first, second]) {
      const row = await getArtworkRow(artwork.id);
      expect(row.sold).toBe(true);
      expect(row.reservedUntil).toBeNull();
      expect(row.reservedByCartId).toBeNull();
    }

    const { items } = await getCart(cart.id);
    expect(items).toEqual([]);

    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: GUEST.customerEmail }),
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: process.env.ADMIN_EMAIL }),
    );
  });

  it("throws EmptyCartError for a Cart with no items", async () => {
    const cart = await insertCart();

    await expect(checkoutCart({ cartId: cart.id, ...GUEST })).rejects.toThrow(
      EmptyCartError,
    );
  });

  it("fails gracefully when a Reservation has expired, leaving the Artwork Available", async () => {
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);
    await db
      .update(artworks)
      .set({ reservedUntil: new Date(Date.now() - 1000) })
      .where(eq(artworks.id, artwork.id));

    await expect(checkoutCart({ cartId: cart.id, ...GUEST })).rejects.toThrow(
      ReservationExpiredError,
    );

    const row = await getArtworkRow(artwork.id);
    expect(row.sold).toBe(false);
  });

  it("rolls back the entire checkout — including still-valid Artworks — when any one Reservation has expired", async () => {
    const valid = await insertArtwork();
    const expired = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, valid.id);
    await addToCart(cart.id, expired.id);
    await db
      .update(artworks)
      .set({ reservedUntil: new Date(Date.now() - 1000) })
      .where(eq(artworks.id, expired.id));

    await expect(checkoutCart({ cartId: cart.id, ...GUEST })).rejects.toThrow(
      ReservationExpiredError,
    );

    const validRow = await getArtworkRow(valid.id);
    expect(validRow.sold).toBe(false);
    expect(validRow.reservedByCartId).toBe(cart.id);

    const { items } = await getCart(cart.id);
    expect(items.map((item) => item.artwork.id)).toEqual([valid.id]);
  });

  it("associates the created Order with the signed-in Customer's account", async () => {
    const customer = await insertCustomer();
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);

    await checkoutCart({ cartId: cart.id, customerId: customer.id, ...GUEST });

    const customerOrders = await getOrdersByCustomer(customer.id);
    expect(customerOrders).toHaveLength(1);
    expect(customerOrders[0].customerId).toBe(customer.id);
    expect(customerOrders[0].items[0]?.artwork.id).toBe(artwork.id);
  });

  it("leaves the Order's customerId null for a guest checkout", async () => {
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);
    // Own email, distinct from the other checkoutCart tests, so the lookup
    // below can't pick up an unrelated Order sharing GUEST's fixed address.
    const guestEmail = uniqueEmail();

    await checkoutCart({
      cartId: cart.id,
      ...GUEST,
      customerEmail: guestEmail,
    });

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, guestEmail));
    expect(order.customerId).toBeNull();
  });

  it("persists shipping and gift details on the Order", async () => {
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);
    const guestEmail = uniqueEmail();

    await checkoutCart({
      cartId: cart.id,
      ...GUEST,
      customerEmail: guestEmail,
      isGift: true,
      giftRecipientName: "Maria Doe",
      giftMessage: "Feliz cumpleaños",
    });

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, guestEmail));
    expect(order.shippingCity).toBe(GUEST.shippingCity);
    expect(order.shippingCountry).toBe(GUEST.shippingCountry);
    expect(order.shippingAddress).toBe(GUEST.shippingAddress);
    expect(order.isGift).toBe(true);
    expect(order.giftRecipientName).toBe("Maria Doe");
    expect(order.giftMessage).toBe("Feliz cumpleaños");
  });

  it("clears gift fields when isGift is false, even if gift text was passed", async () => {
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);
    const guestEmail = uniqueEmail();

    await checkoutCart({
      cartId: cart.id,
      ...GUEST,
      customerEmail: guestEmail,
      giftRecipientName: "Should be ignored",
    });

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, guestEmail));
    expect(order.giftRecipientName).toBeNull();
    expect(order.giftMessage).toBeNull();
  });
});

describe("getOrdersByCustomer", () => {
  it("returns only the given Customer's own Orders, newest first", async () => {
    const customer = await insertCustomer();
    const other = await insertCustomer();
    const older = await insertOrder({
      customerId: customer.id,
      createdAt: new Date(Date.now() - 60_000),
    });
    const newer = await insertOrder({ customerId: customer.id });
    await insertOrder({ customerId: other.id });
    await insertOrder();

    const result = await getOrdersByCustomer(customer.id);

    expect(result.map((order) => order.id)).toEqual([newer.id, older.id]);
  });

  it("returns an empty list for a Customer with no Orders", async () => {
    const customer = await insertCustomer();

    const result = await getOrdersByCustomer(customer.id);

    expect(result).toEqual([]);
  });
});

describe("getOrderById", () => {
  it("returns the Order's detail, including its items, for its own Customer", async () => {
    const customer = await insertCustomer();
    const artwork = await insertArtwork({ title: "Owned artwork" });
    const order = await insertOrder({ customerId: customer.id });
    await db.insert(orderItems).values({
      orderId: order.id,
      artworkId: artwork.id,
      priceCents: artwork.priceCents,
    });

    const result = await getOrderById(order.id, customer.id);

    expect(result?.id).toBe(order.id);
    expect(result?.items).toHaveLength(1);
    expect(result?.items[0].artwork.title).toBe("Owned artwork");
  });

  it("returns null for another Customer's Order (access control)", async () => {
    const owner = await insertCustomer();
    const intruder = await insertCustomer();
    const order = await insertOrder({ customerId: owner.id });

    const result = await getOrderById(order.id, intruder.id);

    expect(result).toBeNull();
  });

  it("returns null for a guest Order with no associated Customer", async () => {
    const customer = await insertCustomer();
    const order = await insertOrder();

    const result = await getOrderById(order.id, customer.id);

    expect(result).toBeNull();
  });

  it("returns null for a non-existent Order id", async () => {
    const customer = await insertCustomer();

    const result = await getOrderById(0, customer.id);

    expect(result).toBeNull();
  });
});

describe("checkoutCart edge cases", () => {
  const buyer = {
    customerName: "Jane Doe",
    customerEmail: "jane@example.com",
    shippingCity: "Toronto",
    shippingCountry: "Canadá",
    shippingAddress: "1 Main St",
    isGift: false,
  };

  it("completes the Order even when no admin address is configured", async () => {
    vi.stubEnv("ADMIN_EMAIL", "");
    try {
      const artwork = await insertArtwork();
      const cart = await insertCart();
      await addToCart(cart.id, artwork.id);

      const order = await checkoutCart({ cartId: cart.id, ...buyer });

      expect(order.items.map(({ id }) => id)).toEqual([artwork.id]);
      expect(sendMock).toHaveBeenCalledWith(
        expect.objectContaining({ to: buyer.customerEmail }),
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("refuses an Artwork hidden after it was added to the Cart", async () => {
    const artwork = await insertArtwork();
    const cart = await insertCart();
    await addToCart(cart.id, artwork.id);
    await db
      .update(artworks)
      .set({ visible: false })
      .where(eq(artworks.id, artwork.id));

    await expect(checkoutCart({ cartId: cart.id, ...buyer })).rejects.toThrow(
      ReservationExpiredError,
    );
    expect((await getArtworkRow(artwork.id)).sold).toBe(false);
  });
});
