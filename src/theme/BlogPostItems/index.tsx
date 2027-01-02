import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import BlogPostItems from '@theme-original/BlogPostItems';
import type {Props} from '@theme/BlogPostItems';

export default function BlogPostItemsWithHeading(props: Props) {
  const {pathname} = useLocation();
  const blogIndex = useBaseUrl('/blog');
  return (
    <>
      {pathname.replace(/\/$/, '') === blogIndex && <h1>Blog</h1>}
      <BlogPostItems {...props} />
      {pathname.replace(/\/$/, '') === blogIndex && (
        <nav aria-label="Browse blog">
          <Link to="/blog/archive">Archive</Link> · <Link to="/blog/tags">Topics</Link> ·{' '}
          <Link to="/blog/authors">Authors</Link>
        </nav>
      )}
    </>
  );
}
