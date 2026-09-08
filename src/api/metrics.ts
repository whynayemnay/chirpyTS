import { Request, Response, NextFunction } from "express";
import { config } from "../config.js";

export function handlerMetricsWrite(_: Request, res: Response) {
  res.set("Content-Type", "text/html; charset=utf-8");
  const htmlString = `<html>
    <body>
      <h1>Welcome, Chirpy Admin</h1>
      <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
    </body>
  </html>`;
  res.send(htmlString);
}

export function handlerMetricsReset(_: Request, res: Response, next: NextFunction) {
  config.api.fileserverHits = 0;
  next();
}
