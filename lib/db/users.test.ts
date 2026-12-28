import { describe, expect, it } from "vitest";
import { verifyCredentials } from "@/lib/auth/credentials";
import {
  changePassword,
  createAdminAccount,
  createCustomerAccount,
  getUserByEmail,
  isCurrentAdminSession,
} from "./users";

function uniqueEmail() {
  return `${crypto.randomUUID()}@example.com`;
}

describe("createCustomerAccount", () => {
  it("creates a non-admin user with a hashed (not plaintext) password", async () => {
    const email = uniqueEmail();

    const user = await createCustomerAccount({
      email,
      password: "correct-horse-battery-staple",
      name: "Ada Customer",
    });

    expect(user.email).toBe(email);
    expect(user.name).toBe("Ada Customer");
    expect(user.isAdmin).toBe(false);
    expect(user.passwordHash).not.toBeNull();
    expect(user.passwordHash).not.toBe("correct-horse-battery-staple");
  });
});

describe("createAdminAccount", () => {
  it("creates an admin user with a hashed password", async () => {
    const email = uniqueEmail();

    const user = await createAdminAccount({
      email,
      password: "correct-horse-battery-staple",
      name: "Vero Admin",
    });

    expect(user.email).toBe(email);
    expect(user.isAdmin).toBe(true);
    expect(user.passwordHash).not.toBeNull();
    expect(user.passwordHash).not.toBe("correct-horse-battery-staple");
  });
});

describe("getUserByEmail", () => {
  it("returns the user matching the given email", async () => {
    const email = uniqueEmail();
    const created = await createCustomerAccount({
      email,
      password: "correct-horse-battery-staple",
    });

    const found = await getUserByEmail(email);

    expect(found?.id).toBe(created.id);
  });

  it("returns undefined when no user matches", async () => {
    const found = await getUserByEmail(uniqueEmail());

    expect(found).toBeUndefined();
  });
});

describe("changePassword", () => {
  const oldPassword = "the-old-password";
  const newPassword = "the-new-password";

  async function insertAdmin() {
    return createAdminAccount({ email: uniqueEmail(), password: oldPassword });
  }

  it("replaces the password and ends the sessions signed in with the old one", async () => {
    const admin = await insertAdmin();
    const email = admin.email;
    const before = await verifyCredentials({ email, password: oldPassword });
    expect(await isCurrentAdminSession(before!)).toBe(true);

    const changed = await changePassword({
      userId: admin.id,
      currentPassword: oldPassword,
      newPassword,
    });

    expect(changed).toBe(true);
    expect(await isCurrentAdminSession(before!)).toBe(false);
    expect(
      await verifyCredentials({ email, password: oldPassword }),
    ).toBeNull();
    const after = await verifyCredentials({ email, password: newPassword });
    expect(await isCurrentAdminSession(after!)).toBe(true);
  });

  it("changes nothing when the current password is wrong", async () => {
    const admin = await insertAdmin();
    const session = await verifyCredentials({
      email: admin.email,
      password: oldPassword,
    });

    const changed = await changePassword({
      userId: admin.id,
      currentPassword: "a-guess",
      newPassword,
    });

    expect(changed).toBe(false);
    expect(await isCurrentAdminSession(session!)).toBe(true);
  });
});

describe("isCurrentAdminSession", () => {
  it("rejects a Customer and an outdated session", async () => {
    const customer = await createCustomerAccount({
      email: uniqueEmail(),
      password: "correct-horse-battery-staple",
    });
    const admin = await createAdminAccount({
      email: uniqueEmail(),
      password: "correct-horse-battery-staple",
    });

    expect(await isCurrentAdminSession(customer)).toBe(false);
    expect(await isCurrentAdminSession({ ...admin, sessionVersion: -1 })).toBe(
      false,
    );
  });
});
