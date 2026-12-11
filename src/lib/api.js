export async function api(path, options) {
  const response = await fetch(path, options)
  if (response.redirected) throw new Error('Your admin session expired. Sign in again.')
  if (response.status === 204) return null
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
  if (!response.ok || data === null) throw Object.assign(
    new Error(data?.error || (response.status === 403 ? 'Admin access is required.' : 'The server could not complete the request.')),
    { code: data?.code, status: response.status },
  )
  return data
}

export async function apiResult(path, method = 'GET', body) {
  try {
    return { data: await api(path, {
      method,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    }), error: null }
  } catch (error) {
    return { data: null, error }
  }
}
