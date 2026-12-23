import {defineWranglerConfig} from 'wrangler/experimental-config';

// cf packs the site with Wrangler, because it doesn't know Docusaurus. This file only says where the built pages are.
export default defineWranglerConfig({assetsDirectory: './build'});
