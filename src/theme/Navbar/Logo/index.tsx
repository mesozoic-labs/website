import Link from '@docusaurus/Link';
import Wordmark from '@site/static/img/mesozoic-labs.svg';

// Inline the SVG so its currentColor follows the header or mobile drawer
// without depending on the browser resolving a fragment in an image URL.
export default function NavbarLogo() {
  return (
    <Link to="/" className="navbar__brand">
      <Wordmark className="navbar__logo" width={192} height={60} />
    </Link>
  );
}
