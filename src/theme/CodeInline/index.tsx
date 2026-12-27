import type {Props} from '@theme/CodeInline';
import {whole} from '@site/src/components/whole';

/** plugins/guide-translate.cjs knows which code somebody types. */
export default function CodeInline({children, ...props}: Props) {
  return <code {...props}>{props.className === 'guide-typed' && typeof children === 'string' ? whole(children) : children}</code>;
}
