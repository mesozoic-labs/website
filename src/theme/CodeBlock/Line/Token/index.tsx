import type {Props} from '@theme/CodeBlock/Line/Token';
import {words} from '@site/src/components/whole';

export default function Token({line, token, children, ...props}: Props) {
  return <span {...props}>{words(children)}</span>;
}
