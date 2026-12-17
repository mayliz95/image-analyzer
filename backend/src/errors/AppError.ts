/**
 * An error that is safe to show to the client: it carries the HTTP status code to
 * respond with and a message written for the API consumer. Internal details (for
 * example what a provider answered) go in `cause`, which is logged but never sent.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'AppError';
  }
}
