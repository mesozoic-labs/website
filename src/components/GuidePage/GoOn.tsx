import {Fragment, useState} from 'react';
import Link from '@docusaurus/Link';
import {update, useGuide, useLoose} from './store';
import {Said, Turn, changesThat, lower, useNews} from './Ticking';
import {CHECK, goOn, readable, stopsOf, type Changes, type Place} from './ticks';
import styles from './styles.module.css';

/** The place where a reader goes on, as a link. While an entry says "Stop", it leads to the top of the chapter: there it stands. */
export function To({next: {stage, chapter, step, check, begin}, blocks}: {next: Place; blocks: Record<string, Changes>}) {
  const hasStop = stopsOf(blocks[stage.block!]).length > 0, at = (address: string) => hasStop ? address.split('#')[0] : address;
  const link = <Link to={at(chapter.address + (step ? `#${step.slug}` : check ? `#${CHECK}` : ''))}>{chapter.title}{step ? `, ${lower(step.label)}` : check ? ', the check at its end' : ''}</Link>;
  return begin ? <><Link to={at(begin.address)}>{begin.words}</Link>, then with {link}</> : link;
}

/** On top of a robot's page, for somebody who has begun. */
export function GoOn() {
  const {robot, blocks, stages} = useGuide(), {kept, begun, lists} = useNews(), loose = useLoose(), [forgotten, setForgotten] = useState(false);
  if (!begun.length) return forgotten ? <Said>Your ticks are gone.</Said> : null;
  const first = begun.map(key => kept[key]!.first.day).sort()[0], way = goOn(stages!, kept);
  const rows = stages!.flatMap(({block, chapters}) => chapters.flatMap(({name, rows = []}) => rows.map(row => Boolean(block && kept[block]?.ticks[`${name}#${row}`]))));
  const forget = () => {
    if (!confirm(`Forget all your ticks on the pages of the ${robot.name}? Nobody can bring them back.`)) return;
    Object.keys(blocks).forEach(key => update(key, {}, () => null));
    setForgotten(true);
  };
  return (
    <aside className={styles.panel} aria-label="Your build">
      {way?.turn && <Turn block={way.turn.block!} again={way.turn.again} />}
      {way?.next && <p className={way.turn ? undefined : styles.goOn}>{way.turn ? `Was it the last ${way.turn.again.what}? Then go on with ` : 'Go on with '}<To next={way.next} blocks={blocks} /></p>}
      {way && !way.next && <p className={way.turn ? undefined : styles.goOn}>{way.turn ? `Was it the last ${way.turn.again.what}? Then you` : 'You'} have done everything that is ready.</p>}
      {rows.some(Boolean) && <p>Parts that you have: {rows.filter(Boolean).length} of {rows.length}.</p>}
      <p>Since you began on {readable(first)}{lists.length > 0 && ': '}
        {lists.map(({address, owner, entries}, i) => <Fragment key={address}>{i > 0 && ', and '}<Link to={address}>{changesThat(entries.length)}</Link>{owner && ` in the list of the ${owner}`}</Fragment>)}
        {!lists.length && ' nothing has changed that a builder has to know'}.</p>
      <p>{loose ? 'This browser does not keep your ticks. They are gone when you close the page.' : 'Your ticks stay in this browser and go nowhere.'} <button type="button" onClick={forget}>Forget all my ticks</button></p>
    </aside>
  );
}
