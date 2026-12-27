import type {ReactNode} from 'react';

const mark = (text: string, piece: RegExp, name: string): ReactNode[] =>
  text.split(piece).map((part, i) => i % 2 ? <span key={i} className={name}>{part}</span> : part);

/**
 * A browser breaks a line behind a hyphen too. "--hours" then reads as "-" and "-hours" to somebody who types it. This marks
 * the words with a hyphen in a box of commands, so that styles can keep them together. An address may still break behind a slash.
 */
export const words = (text: string) => mark(text, /([^\s/]*-[^\s/]*\/?)/, 'code-word');

/** In a sentence only each hyphen with the letters beside it. A word that is longer than the line has to break somewhere else. */
export const hyphens = (text: string) => mark(text, /([^\s/-]?(?:-[^\s/-]?)+)/, 'code-hyphen');
