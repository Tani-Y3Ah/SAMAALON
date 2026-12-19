export type PreparedImage = { buffer: Buffer; ext: string }

const bucket = "uploads"

type Credentials = { url: string; key: string }

function credentials(): Credentials {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "")
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Supabase storage is not configured")
  }
  return { url, key }
}

function authHeaders({ key }: Credentials, contentType?: string) {
  return {
    apikey: key,
    // New sb_secret_ keys authenticate via apikey; only legacy JWT keys need Bearer auth.
    ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
    ...(contentType ? { "Content-Type": contentType } : {}),
  }
}

function mimeFor(ext: string) {
  return ext === "jpg" ? "image/jpeg" : `image/${ext}`
}

export async function uploadStorageImage(
  prepared: PreparedImage,
  path: string
): Promise<{ url: string; remove: () => Promise<void> }> {
  const creds = credentials()
  const encoded = path.split("/").map(encodeURIComponent).join("/")
  const object = `${creds.url}/storage/v1/object/${bucket}/${encoded}`
  const publicUrl = `${creds.url}/storage/v1/object/public/${bucket}/${encoded}`
  const remove = async () => {
    const res = await fetch(object, {
      method: "DELETE",
      headers: authHeaders(creds),
    })
    if (!res.ok && res.status !== 404) {
      throw new Error("Photo cleanup failed")
    }
  }

  try {
    const res = await fetch(object, {
      method: "POST",
      headers: authHeaders(creds, mimeFor(prepared.ext)),
      body: new Uint8Array(prepared.buffer),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as {
        message?: string
        error?: string
      } | null
      const detail = data?.message ?? data?.error
      throw new Error(
        detail ? `Photo upload failed: ${detail}` : "Photo upload failed"
      )
    }
    return { url: publicUrl, remove }
  } catch (error) {
    console.error("Supabase upload failed", error)
    try {
      await remove()
    } catch (cleanupError) {
      console.error("Upload cleanup failed", cleanupError)
    }
    throw error
  }
}
