import { describe, it, expect, beforeAll } from "vitest";
import { checkPasswordHash, hashPassword, makeJWT, validateJWT } from "../api/auth.js";
import { UserNotAuthenticatedError } from "../api/errors.js";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";
  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    const result = await checkPasswordHash(password1, hash1);
    expect(result).toBe(true);
  });
});

describe("JWT", () => {
  const secret = "test-secret";
  const wrongSecret = "wrong-secret";
  const userID = "test-user-123";
  let validToken: string;


  beforeAll(() => {
    validToken = makeJWT(userID, 60, secret);
  });

  it("should create and validate a JWT", () => {
    const result = validateJWT(validToken, secret);
    expect(result).toBe(userID);
  });

  it("should throw an error for an invalid token", () => {
    expect(() => validateJWT("invalid.token.here", secret)).toThrow(UserNotAuthenticatedError);
  });

  it("should throw an error for a token with the wrong secret", () => {
    expect(() => validateJWT(validToken, wrongSecret)).toThrow(UserNotAuthenticatedError);
  });
});
