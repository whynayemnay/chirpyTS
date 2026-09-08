import { Request, Response } from "express";
import { respondWithError, respondWithJSON } from "./json.js";
import { updateUserIsChirpyRed } from "../db/queries/users.js";
import { getAPIKey } from "./auth.js";
import { config } from "../config.js";


export async function handlerPolkaWebhook(req: Request, res: Response) {
  type params = {
    event: string;
    data: {
      userId: string;
    };
  };

  const apiKey = await getAPIKey(req);
  if (!apiKey) {
    respondWithError(res, 401, "no api key")
    return
  } else {
    if (apiKey !== config.polka.key) {
      respondWithError(res, 401, "invalid api key")
      return
    }
  }

  const { event, data } = req.body as params;
  if (event !== "user.upgraded") {
    respondWithError(res, 204, "event must be user.upgraded")
    return
  }
  const updatedUser = await updateUserIsChirpyRed(data.userId, true)
  if (!updatedUser) {
    respondWithError(res, 404, "user not found")
    return
  }
  respondWithJSON(res, 204, { })
}
