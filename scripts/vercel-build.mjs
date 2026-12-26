import { execSync } from "node:child_process"
import { pathToFileURL } from "node:url"
import "dotenv/config"

export function migrationDatabaseUrl(value) {
  if (!value)
    throw new Error("DATABASE_URL is required for production migrations")
  const url = new URL(value)
  if (url.port === "6543") url.port = "5432"
  return url.toString()
}

export function runVercelBuild() {
  // Only production deploys mutate the database; previews share the production database.
  if (process.env.VERCEL_ENV === "production") {
    execSync("npx prisma migrate deploy", {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL: migrationDatabaseUrl(process.env.DATABASE_URL),
      },
    })
  }

  execSync("npm run build", { stdio: "inherit" })
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runVercelBuild()
}
