import { Request, Response } from 'express';
import { config } from '../config.js';
import { respondWithError } from './json.js';
import { BadRequestError, NotFoundError, UserForbiddenError, UserNotAuthenticatedError } from './errors.js';


export function middlewareLogResponse(req: Request, res: Response, next: Function) {
    res.on('finish', () => {
      const statusCode = res.statusCode;
      if (statusCode >= 300) {
        console.log(`[NON-OK] ${req.method} ${req.url} - Status: ${statusCode}`);
      }
    });
  next();
}

export function middlewareMetrics(req: Request, res: Response, next: Function) {
  config.api.fileserverHits++;
  next();
}

export function middlewareErrorHandler(err: Error, req: Request, res: Response, next: Function) {
  let resCode = 500;
  let message = "Something went wrong on our end";

  if (err instanceof BadRequestError) {
    resCode = 400;
    message = err.message;
  } else if (err instanceof NotFoundError) {
    resCode = 404;
    message = err.message;
  } else if (err instanceof UserForbiddenError) {
    resCode = 403;
    message = err.message;
  } else if (err instanceof UserNotAuthenticatedError) {
    resCode = 401;
    message = err.message;
  }

  respondWithError(res, resCode, message);
}
