import { readFile } from "fs/promises"

const envRaw = await readFile(new URL("./.env", import.meta.url), "utf8")
const env = Object.fromEntries(
  envRaw
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))
    .map(line => {
      const idx = line.indexOf("=")
      return [line.slice(0, idx), line.slice(idx + 1)]
    })
)

const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error("Missing Supabase env vars")

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
}

const email = "admin@yume-semi-joias.test"
const password = "Admin123!"
console.log(`Creating admin user for ${email}`)

async function parseJsonResponse(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const listRes = await fetch(
  `${url}/auth/v1/admin/users?email=${encodeURIComponent(email)}`,
  { method: "GET", headers }
)
const listData = await parseJsonResponse(listRes)
if (!listRes.ok) throw new Error(`Unable to list users: ${JSON.stringify(listData)}`)

const users = Array.isArray(listData)
  ? listData
  : Array.isArray(listData.users)
  ? listData.users
  : []

let user = users[0] ?? null
if (user) {
  console.log("Found existing user", user.id)
  const confirmRes = await fetch(`${url}/auth/v1/admin/users/${user.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ email_confirm: true }),
  })
  if (!confirmRes.ok) {
    if (confirmRes.status === 405) {
      console.warn("Email confirmation is not supported by this Supabase endpoint; skipping confirmation.")
    } else {
      const confirmData = await parseJsonResponse(confirmRes)
      throw new Error(`Unable to confirm existing user: ${JSON.stringify(confirmData)}`)
    }
  } else {
    const confirmData = await parseJsonResponse(confirmRes)
    console.log("Confirmed existing user email", confirmData ?? "")
  }
} else {
  const createRes = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: "admin" },
    }),
  })
  const createData = await parseJsonResponse(createRes)
  if (!createRes.ok) throw new Error(`Unable to create admin user: ${JSON.stringify(createData)}`)
  user = createData
  console.log("Created new auth user", user.id)
}

const perfilBody = [
  {
    id: user.id,
    nome: "Administrador",
    telefone: null,
    cpf: null,
    endereco: {},
    is_admin: true,
  },
]

try {
  const perfilRes = await fetch(`${url}/rest/v1/perfis?on_conflict=id`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify(perfilBody),
  })
  const perfilData = await parseJsonResponse(perfilRes)
  if (!perfilRes.ok) throw new Error(`Unable to upsert perfis: ${JSON.stringify(perfilData)}`)
  console.log("Upserted perfis row for admin:", JSON.stringify(perfilData))
} catch (error) {
  console.warn("Warning: admin user was created, but perfis upsert failed.", error)
  console.warn("Verify that the public.perfis table exists and the Supabase schema cache is refreshed.")
}
