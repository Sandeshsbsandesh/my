import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { sqlClient } from "../../functions/_lib/crm-db.js"
import {
  assertOrgMember,
  createUser,
  ensureUserWorkspace,
  listUserWorkspaces,
  signUserToken,
} from "../../functions/_lib/crm-auth.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "../..")
for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(join(root, file), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!m || process.env[m[1]]) continue
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
    }
  } catch {
    /* optional */
  }
}

const sql = sqlClient(process.env)
const email = `auth-test-${Date.now()}@example.com`
const user = await createUser(sql, { email, name: "Auth Test", password: "password123" })
await ensureUserWorkspace(sql, user, "Auth Test Co")
const token = await signUserToken(process.env, user)
const ws = await listUserWorkspaces(sql, user.id)
console.log("user", user.email, "workspaces", ws.map((w) => w.slug).join(","))
try {
  await assertOrgMember(sql, user.id, "goodkarma")
  console.log("FAIL: should not access goodkarma")
  process.exit(1)
} catch (e) {
  console.log("blocked goodkarma:", e.message)
}
console.log("token_len", token.length)
console.log("smoke-auth ok")
