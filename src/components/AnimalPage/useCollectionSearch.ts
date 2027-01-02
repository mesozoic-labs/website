import {useHistory, useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useIsomorphicLayoutEffect from '@docusaurus/useIsomorphicLayoutEffect';

// Carry just the collection's validated filters in each browser history entry.
// Species URLs stay shareable, including their own model query and study anchors.
export function useCollectionSearch(filters?: string): string {
  const history = useHistory();
  const {pathname} = useLocation();
  const browser = useIsBrowser();
  const search = filters ?? (browser ? window.history.state?.collectionSearch : '') ?? '';

  useIsomorphicLayoutEffect(() => {
    if (!search) return;
    return history.listen((next, action) => {
      if (!next.pathname.startsWith('/animals/')) return;
      // Back and Forward already have their own state. A native #link also
      // fires POP but starts a fresh entry without a router key.
      const anchor = next.pathname === pathname && next.hash && !next.key;
      if (action === 'POP' && !anchor) return;
      window.history.replaceState({...window.history.state, collectionSearch: search}, '');
    });
  }, [history, pathname, search]);

  return search;
}
