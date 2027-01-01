import {useLocation} from '@docusaurus/router';
import NavbarNavLink from '@theme-original/NavbarItem/NavbarNavLink';
import type {Props} from '@theme/NavbarItem/NavbarNavLink';
import {PLAYGROUND, playgroundFrom} from '@site/src/data/links';

// Desktop and mobile menus both render this link.
export default function NavLink(props: Props) {
  const {pathname} = useLocation();
  if (props.href === PLAYGROUND) return <NavbarNavLink {...props} href={playgroundFrom(pathname)} />;
  return <NavbarNavLink {...props} />;
}
