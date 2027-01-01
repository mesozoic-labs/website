import ColorModeToggle from '@theme-original/Navbar/ColorModeToggle';
import type {Props} from '@theme/Navbar/ColorModeToggle';
import clsx from 'clsx';

export default function NavbarColorModeToggle({className}: Props) {
  return <ColorModeToggle className={clsx('ml-mode', className)} />;
}
