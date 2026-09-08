import express from "express";
import postgres from "postgres"
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js"

import { handlerReadiness } from "./api/readiness.js";
import { middlewareLogResponse } from "./api/middleware.js";
import { middlewareMetrics, middlewareErrorHandler } from "./api/middleware.js";
import { handlerMetricsReset, handlerMetricsWrite } from "./api/metrics.js";
import { handlerPostUser, handlerDeleteAllUsers, handlerUserLogin, handlerUpdateUser } from "./api/user.js";
import { handlerRefresh, handlerRevoke } from "./api/auth.js";
import { handlerPostChirp, handlerGetChirps, handlerGetChirpById, handlerDeleteChirpById } from "./api/chirp.js";

import { config } from "./config.js";

import { handlerPolkaWebhook } from "./api/polka.js";


const migrationClient = postgres(config.db.dbURL, { max: 1});
await migrate(drizzle(migrationClient), config.db.migrationConfig);

const app = express();


app.use(express.json());

app.use(middlewareLogResponse);
app.use("/app", middlewareMetrics, express.static("./src/app"));

app.post("/admin/reset", handlerMetricsReset, handlerDeleteAllUsers);
app.post("/api/users", handlerPostUser);
app.post("/api/chirps", handlerPostChirp);
app.post("/api/login", handlerUserLogin);
app.post("/api/refresh", handlerRefresh);
app.post("/api/revoke", handlerRevoke);
app.post("/api/polka/webhooks", handlerPolkaWebhook)

app.put("/api/users", handlerUpdateUser)

app.delete("/api/chirps/:chirpId", handlerDeleteChirpById);

app.get("/admin/metrics", handlerMetricsWrite);
app.get("/api/chirps", handlerGetChirps);
app.get("/api/chirps/:id", handlerGetChirpById);
app.get("/api/healthz", handlerReadiness);


app.use(middlewareErrorHandler);

app.listen(config.api.port, () => {
  console.log(`Server is running at http://localhost:${config.api.port}`);
});
