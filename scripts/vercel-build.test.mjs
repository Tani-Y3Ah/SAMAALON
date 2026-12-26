import assert from "node:assert/strict"
import test from "node:test"
import { migrationDatabaseUrl } from "./vercel-build.mjs"

test("migrationDatabaseUrl uses the session pooler port for migrations", () => {
  assert.equal(
    migrationDatabaseUrl(
      "postgresql://postgres:pw@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?sslmode=require"
    ),
    "postgresql://postgres:pw@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require"
  )
  assert.equal(
    migrationDatabaseUrl(
      "postgresql://postgres:pw@db.example.supabase.co:5432/postgres"
    ),
    "postgresql://postgres:pw@db.example.supabase.co:5432/postgres"
  )
  assert.throws(() => migrationDatabaseUrl(undefined), /DATABASE_URL/)
})
