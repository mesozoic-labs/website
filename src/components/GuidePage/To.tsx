import Link from '@docusaurus/Link';
import {CHECK, lower, stopsOf, type Changes, type Place} from './ticks';

/** The place where a reader goes on, as a link. While an entry says "Stop", it leads to the top of the chapter: there it stands. */
export function To({next: {stage, chapter, step, check, begin}, blocks}: {next: Place; blocks: Record<string, Changes>}) {
  const hasStop = stopsOf(blocks[stage.block!]).length > 0, at = (address: string) => hasStop ? address.split('#')[0] : address;
  const link = <Link to={at(chapter.address + (step ? `#${step.slug}` : check ? `#${CHECK}` : ''))}>{chapter.title}{step ? `, ${lower(step.label)}` : check ? ', the check at its end' : ''}</Link>;
  return begin ? <><Link to={at(begin.address)}>{begin.words}</Link>, then with {link}</> : link;
}
