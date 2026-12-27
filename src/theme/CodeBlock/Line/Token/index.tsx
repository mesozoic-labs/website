import type {Props} from '@theme/CodeBlock/Line/Token';
import {whole} from '@site/src/components/whole';

export default function Token({line, token, children, ...props}: Props) {
  return <span {...props}>{whole(children)}</span>;
}
