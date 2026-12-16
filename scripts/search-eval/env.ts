// Reads .env files as `next dev` does. Imported first: the database client needs them at load.
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd(), true);
