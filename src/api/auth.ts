import { hash, verify} from "argon2";
import jwt, { JwtPayload } from "jsonwebtoken";
import { UserNotAuthenticatedError } from "./errors.js";
import { Response, Request } from "express";
import { randomBytes } from "node:crypto";
import { config } from "../config.js";
import { respondWithJSON } from "./json.js";
import { revokeRefreshToken, userForRefreshToken } from "../db/queries/refreshToken.js";



export async function hashPassword(password: string): Promise<string> {
  const hashedPassword = await hash(password);
  return hashedPassword;
}

export async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  try {
    const isValid = await verify(hash, password);
    return isValid;
  } catch {
    return false;
  }
}

type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT(
  userID: string,
  expiresInSeconds: number,
  secret: string,
): string {
  const issuedAt = Math.floor(Date.now() / 1000);
  const expiration = issuedAt + expiresInSeconds;

  const token = jwt.sign(
    {
      iss: config.jwt.issuer,
      sub: userID,
      iat: issuedAt,
      exp: expiration,
    } satisfies payload,
    secret,
    { algorithm: "HS256" },
  );

  return token;
}

export function validateJWT(tokenString: string, secret: string): string {
  let decoded: payload;
  try {
    decoded = jwt.verify(tokenString, secret) as JwtPayload;
  } catch {
    throw new UserNotAuthenticatedError("Invalid token");
  }

  if (decoded.iss !== config.jwt.issuer) {
    throw new UserNotAuthenticatedError("Invalid token issuer");
  }

  if (!decoded.sub) {
    throw new UserNotAuthenticatedError("No user ID in token");
  }

  return decoded.sub;
}

export function getBearerToken(req: Request): string {
  const authHaeder = req.get("Authorization");
  if (!authHaeder) {
    throw new UserNotAuthenticatedError("No token provided");
  }
  const parts = authHaeder.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    throw new UserNotAuthenticatedError("Invalid token format");
  }
  return parts[1];
}

export function makeRefreshToken(userId: string, expiresAt: Date): string {
  return randomBytes(32).toString("hex");

}

export async function handlerRevoke(req: Request, res: Response) {
  const refreshToken = getBearerToken(req);
  await revokeRefreshToken(refreshToken);
  res.status(204).send();
}

export async function handlerRefresh(req: Request, res: Response) {
  let refreshToken = getBearerToken(req);

  const result = await userForRefreshToken(refreshToken);
  if (!result) {
    throw new UserNotAuthenticatedError("invalid refresh token");
  }

  const user = result.user;
  const accessToken = makeJWT(
    user.id,
    config.jwt.defaultDuration,
    config.jwt.secret,
  );

  type response = {
    token: string;
  };

  respondWithJSON(res, 200, {
    token: accessToken,
  } satisfies response);
}

export async function getAPIKey(req: Request): Promise<string> {
  return req.get("Authorization")?.split(" ")[1] ?? "";
}
