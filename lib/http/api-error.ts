/** An error that is safe to show to the client. Anything else becomes a generic 500. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const badRequest = (message: string, code = 'BAD_REQUEST') => new ApiError(400, message, code)
export const unauthorized = (message = 'Please sign in to continue') => new ApiError(401, message, 'UNAUTHORIZED')
export const forbidden = (message = 'You do not have access to this') => new ApiError(403, message, 'FORBIDDEN')
export const notFound = (message = 'We could not find what you were looking for') => new ApiError(404, message, 'NOT_FOUND')
