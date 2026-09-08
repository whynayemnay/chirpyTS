import { NextFunction, Request, Response } from "express";
import { respondWithError, respondWithJSON } from "./json.js";
import {
  BadRequestError,
  NotFoundError,
  UserForbiddenError,
} from "./errors.js";
import {
  deleteChirpById,
  getAllChirps,
  getChirpById,
  getChirpsByUserId,
  postChirp,
} from "../db/queries/chirps.js";
import { getBearerToken, validateJWT } from "./auth.js";
import { config } from "../config.js";

const profaneWords = ["kerfuffle", "sharbert", "fornax"];

function cleanBody(body: string, badWords: string[]): string {
  const words = body.split(" ");
  const badWordsLower = new Set(badWords.map((w) => w.toLowerCase()));
  const cleaned = words.map((word) => {
    if (badWordsLower.has(word.toLowerCase())) {
      return "****";
    }
    return word;
  });
  return cleaned.join(" ");
}

export function handlerValidateChirp(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  type parameters = {
    body: string;
  };
  const param: parameters = req.body;

  const maxChirpLength = 140;
  if (param.body.length > maxChirpLength) {
    next(new BadRequestError("Chirp is too long. Max length is 140"));
    return;
  }

  const cleanedBody = cleanBody(param.body, profaneWords);

  respondWithJSON(res, 200, { cleanedBody });
}

export async function handlerPostChirp(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  type params = {
    body: string;
  };

  const params: params = req.body;
  const bearerToken = getBearerToken(req);
  const jwtUSER = validateJWT(bearerToken, config.jwt.secret);
  const maxChirpLength = 140;
  if (params.body.length > maxChirpLength) {
    next(new BadRequestError("Chirp is too long. Max length is 140"));
    return;
  }

  const cleanedBody = cleanBody(params.body, profaneWords);

  const chirp = await postChirp({ body: cleanedBody, userId: jwtUSER });

  respondWithJSON(res, 201, chirp);
}

export async function handlerGetChirps(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  let authorId = "";
  let sort: "asc" | "desc" = "asc";
  let sortQuery = req.query.sort as string | undefined;
  if (sortQuery === "asc" || sortQuery === "desc") {
    sort = sortQuery;
  }
  let authorIdQuery = req.query.authorId as string | undefined;
  if (typeof authorIdQuery === "string") {
    authorId = authorIdQuery;
  } else {
    const chirps = await getAllChirps(sort);
    return respondWithJSON(res, 200, chirps);
  }
  const chirps = await getChirpsByUserId(authorId);
  return respondWithJSON(res, 200, chirps);
}

export async function handlerGetChirpById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const id = req.params.id;
  if (typeof id !== "string" || id.length === 0) {
    next(new BadRequestError("id must be a non-empty string"));
    return;
  }

  const chirp = await getChirpById(id);
  if (!chirp) {
    next(new NotFoundError("Chirp not found"));
    return;
  }
  respondWithJSON(res, 200, chirp);
}

export async function handlerDeleteChirpById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = getBearerToken(req);
  const chirpId = req.params.chirpId;
  if (typeof chirpId !== "string" || chirpId.length === 0) {
    next(new BadRequestError("chirpId must be a non-empty string"));
    return;
  }
  const jwtUSER = validateJWT(token, config.jwt.secret);
  const chirp = await getChirpById(chirpId);
  if (!chirp) {
    next(new NotFoundError("Chirp not found"));
    return;
  }
  if (chirp.userId !== jwtUSER) {
    next(new UserForbiddenError("You are not authorized to delete this chirp"));
    return;
  }
  await deleteChirpById(chirpId);
  respondWithJSON(res, 204, null);
}
