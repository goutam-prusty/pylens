/** A readable file name for code opened from a lesson or reference entry.
 *  Drops the internal id prefix ("pat-", "py-") and adds _demo so the name can never shadow a standard-library module. */
export function demoName(id: string): string {
  const parts = id.split('-')
  if (parts.length > 1 && parts[0].length <= 3) parts.shift()
  return (parts.join('_').replace(/[^A-Za-z0-9_]/g, '') || 'snippet') + '_demo.py'
}
