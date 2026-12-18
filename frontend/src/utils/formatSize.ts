const BYTES_PER_MB = 1024 * 1024

/** Writes a size for the user in megabytes, with a decimal only when it is needed. */
export function formatSize(bytes: number): string {
  const megabytes = Math.round((bytes / BYTES_PER_MB) * 10) / 10
  return `${megabytes} MB`
}
