import type { MigrationConfig } from "drizzle-orm/migrator";
process.loadEnvFile();

type Config = {
    api: APIConfig;
    db: DBConfig;
    jwt: JWTConfig;
    polka: PolkaConfig;
}

type APIConfig = {
    fileserverHits: number;
    port: number;
    platform: string;
}

type PolkaConfig = {
  key: string;
}

type DBConfig = {
  dbURL: string;
  migrationConfig: MigrationConfig;
}

type JWTConfig = {
  secret: string;
  issuer: string;
  defaultDuration: number;
  refreshDuration: number;
}



function envOrThrow(key: string) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Environment variable ${key} is not set`);
  }
  return value;
}

const migrationConfig: MigrationConfig = {
    migrationsFolder: "./src/db/migrations",
};

export const config: Config = {
    api: {
        fileserverHits: 0,
        port: Number(envOrThrow("PORT")),
        platform: envOrThrow("PLATFORM"),
    },
    db: {
        dbURL: envOrThrow("DB_URL"),
        migrationConfig: migrationConfig,
    },
    jwt: {
      secret: envOrThrow("SECRET"),
    issuer: "chirpy",
    defaultDuration: 60 * 60, // 1 hour
    refreshDuration: 60 * 60 * 24 * 60 * 1000, // 60 days in milliseconds
  },
  polka: {
    key: envOrThrow("POLKA_KEY"),
  },
};
