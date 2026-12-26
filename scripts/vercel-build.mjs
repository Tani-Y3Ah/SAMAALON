import { execSync } from "node:child_process"

// Only production deploys mutate the database; previews share the production database.
if (process.env.VERCEL_ENV === "production") {
  execSync("npx prisma migrate deploy", { stdio: "inherit" })
}

execSync("npm run build", { stdio: "inherit" })
