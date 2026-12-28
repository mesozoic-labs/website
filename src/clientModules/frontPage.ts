import type {ClientModule} from '@docusaurus/types';

// Links from one section of the front page to another glide there. All other jumps happen at once.
const frontPage: ClientModule = {
  onRouteUpdate({location, previousLocation}) {
    const inside = location.pathname === '/' && previousLocation?.pathname === '/' && location.hash;
    document.documentElement.style.scrollBehavior = inside ? 'smooth' : '';
  },
};

export default frontPage;
