/** The GitHub repository of this site. The edit and recording links use it. */
export const SITE_REPOSITORY = 'mesozoic-labs/website';

/** The address of a file of this site on GitHub. The path starts with a slash. */
export function siteFile(path: string, revision = 'main'): string {
  return `https://github.com/${SITE_REPOSITORY}/blob/${revision}${path}`;
}
