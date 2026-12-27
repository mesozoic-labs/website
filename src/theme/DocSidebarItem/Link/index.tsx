import {useBlocks} from '@site/src/components/GuidePage/store';
import {CHECK} from '@site/src/components/GuidePage/ticks';
import DocSidebarItemLink from '@theme-original/DocSidebarItem/Link';
import type {Props} from '@theme/DocSidebarItem/Link';
import styles from './styles.module.css';

/** In the menu of a build guide, chapters that the reader has done carry a check mark. */
export default function MenuLink(props: Props) {
  const {item} = props, {block, chapter} = (item.customProps ?? {}) as {block?: string; chapter?: string};
  const done = `${chapter}#${CHECK}` in (useBlocks(block ? {[block]: {}} : {})[block!]?.ticks ?? {});
  return done ? <DocSidebarItemLink {...props} item={{...item, className: styles.done}} aria-label={`${item.label}, done`} /> : <DocSidebarItemLink {...props} />;
}
