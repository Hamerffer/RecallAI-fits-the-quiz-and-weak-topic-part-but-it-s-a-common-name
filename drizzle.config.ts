import { defineConfig } from "drizzle-kit";

process.loadEnvFile(); // reads .env, no dotenv needed

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
