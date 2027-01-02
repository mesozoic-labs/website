const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = function animalPages({siteDir}) {
  const catalogPath = path.join(siteDir, 'src/data/species.generated.json');
  const profileDir = path.join(siteDir, 'src/pages/animals');
  return {
    name: 'animal-pages',
    getPathsToWatch() {
      return [catalogPath, path.join(profileDir, '*.tsx')];
    },
    async loadContent() {
      const [catalogJson, profiles] = await Promise.all([fs.readFile(catalogPath, 'utf8'), fs.readdir(profileDir)]);
      const catalog = JSON.parse(catalogJson);
      const existingPages = new Set(profiles);
      // Independent screens use curated routes, including /animals/stegosaurus.
      const species = new Set(
        catalog.models.filter(model => model.workflow === 'curriculum').map(model => model.species),
      );
      return [...species].filter(slug => !existingPages.has(slug + '.tsx'));
    },
    contentLoaded({content, actions}) {
      for (const slug of content) {
        const path = '/animals/' + slug;
        const page = {component: '@site/src/components/AnimalPage', exact: true};
        actions.addRoute({...page, path, props: {slug}});
        // This training-model alias already has a separate public species route.
        if (slug !== 'triceratops_horridus') {
          actions.addRoute({...page, path: path + '/simulations', props: {slug, simulations: true}});
        }
      }
    },
  };
};
