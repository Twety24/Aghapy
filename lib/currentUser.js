// Reads the signed-in user from the JWT (verified locally when the project uses signing keys),
// instead of calling the Auth server on every request.
export async function currentUser(db) {
  const { data, error } = await db.auth.getClaims()
  const c = data?.claims
  if (error || !c?.sub) return null
  return { id: c.sub, email: c.email || null }
}
