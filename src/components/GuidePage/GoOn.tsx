import {Fragment, useState} from 'react';
import Link from '@docusaurus/Link';
import {update, useGuide} from './store';
import {KEPT, Kept, Said, Turn, changesThat, useNews} from './Ticking';
import {goOn, readable} from './ticks';
import {To} from './To';
import styles from './styles.module.css';

/** On top of a robot's page, for somebody who has begun. */
export function GoOn() {
  const {robot, blocks, stages} = useGuide(), {kept, begun, lists} = useNews(), [forgotten, setForgotten] = useState(false);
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
      <Kept block={begun[0]} fine={KEPT} />
      <p><button type="button" onClick={forget}>Forget all my ticks</button></p>
    </aside>
  );
}
