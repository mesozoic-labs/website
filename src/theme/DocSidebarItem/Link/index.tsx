import {useBlocks} from '@site/src/components/GuidePage/store';
import {isDone, type Changes} from '@site/src/components/GuidePage/ticks';
import DocSidebarItemLink from '@theme-original/DocSidebarItem/Link';
import type {Props} from '@theme/DocSidebarItem/Link';
import styles from './styles.module.css';

/** In the menu of a build guide, chapters that the reader has done carry a check mark. `again`: see isDone. */
export default function MenuLink(props: Props) {
  const {item} = props, {block, chapter, again, renamed = {}} = (item.customProps ?? {}) as {block?: string; chapter?: string; again?: string[]; renamed?: Changes['renamed']};
  const done = isDone(chapter, useBlocks(block ? {[block]: renamed} : {})[block!], again);
  return done ? <DocSidebarItemLink {...props} item={{...item, className: styles.done}} aria-label={`${item.label}, done`} /> : <DocSidebarItemLink {...props} />;
}
