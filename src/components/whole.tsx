import type {ReactNode} from 'react';

/**
 * A browser breaks a line behind a hyphen too. "--hours" then reads as "-" and "-hours" to somebody who types it. This marks
 * the words with a hyphen, so that styles can keep them together. An address may still break behind a slash.
 */
export const whole = (text: string): ReactNode[] =>
  text.split(/([^\s/]*-[^\s/]*\/?)/).map((piece, i) => i % 2 ? <span key={i} className="code-word">{piece}</span> : piece);
