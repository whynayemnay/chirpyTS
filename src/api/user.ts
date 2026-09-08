import { Request, Response } from "express";
import { createUser, deleteAllUsers, getUserByEmail, updateUser } from "../db/queries/users.js";
import type { NewUser } from "../db/schema.js";
import { respondWithJSON } from "./json.js";
import { checkPasswordHash, getBearerToken, hashPassword, makeJWT, makeRefreshToken, validateJWT } from "./auth.js";
import { config } from "../config.js";
import { saveRefreshToken } from "../db/queries/refreshToken.js";

export async function handlerPostUser(req: Request, res: Response) {
  type parameters = {
    email: string;
    password: string;
  };

  const param: parameters = req.body
  const unhashedPassword = param.password;
  const hashedPassword = await hashPassword(unhashedPassword);


  const user = await createUser({
    email: param.email,
    hashed_password: hashedPassword,
  });

  type UserResponse = Omit<NewUser, "hashed_password"> & { isChirpyRed: boolean };
  const userResponse: UserResponse = {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    isChirpyRed: user.is_chirpy_red,
  };
  respondWithJSON(res, 201, userResponse);
}

export async function handlerDeleteAllUsers(_: Request, res: Response) {
  if (process.env.PLATFORM !== "dev") {
    respondWithJSON(res, 403, { message: "Not allowed" })
    return
  }
  await deleteAllUsers();
  respondWithJSON(res, 200, { message: "All users deleted" })
}

export async function handlerUserLogin(req: Request, res: Response) {
  type parameters = {
    email: string;
    password: string;
    expiresInSeconds?: number;
  };

  const DEFAULT_EXPIRES_IN_SECONDS = 60 * 60; // 1 hour

  const param: parameters = req.body
  const expiresInSeconds = param.expiresInSeconds ?? DEFAULT_EXPIRES_IN_SECONDS;

  const user = await getUserByEmail(param.email);
  if (!user) {
    respondWithJSON(res, 404, { message: "incorrect email or password" });
    return;
  }

  const isValid = await checkPasswordHash(param.password, user.hashed_password);
  if (!isValid) {
    respondWithJSON(res, 401, { message: "incorrect email or password" });
    return;
  }

  const sixtyDaysAsDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

  const accessToken = makeJWT(user.id, expiresInSeconds, config.jwt.secret);
  const refreshToken = makeRefreshToken(user.id, sixtyDaysAsDate);

  await saveRefreshToken(user.id, refreshToken);

  type LoginResponse = Omit<NewUser, "hashed_password"> & {
    token: string;
    refreshToken: string;
    isChirpyRed: boolean;
  };

  const loginResponse: LoginResponse = {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    isChirpyRed: user.is_chirpy_red,
    token: accessToken,
    refreshToken,
  };

  respondWithJSON(res, 200, loginResponse);
}

export async function handlerUpdateUser(req: Request, res: Response) {
  const token = getBearerToken(req);
  const userId = validateJWT(token, config.jwt.secret);

  type Params = {
    email: string;
    password: string;
  };

  const params: Params = req.body;
  const hashedPassword = await hashPassword(params.password);
  const updatedUser = await updateUser(userId, params.email, hashedPassword);

  if (!updatedUser) {
    respondWithJSON(res, 401, { message: "unauthorized" });
    return;
  }

  respondWithJSON(res, 200, {
    id: updatedUser.id,
    email: updatedUser.email,
    createdAt: updatedUser.createdAt,
    updatedAt: updatedUser.updatedAt,
  });
}
