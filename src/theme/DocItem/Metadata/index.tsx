import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {PageMetadata} from '@docusaurus/theme-common';
import DocItemMetadata from '@theme-original/DocItem/Metadata';

// Keep document headings, sidebar labels and pagination independent of the tab title.
export default function DocMetadata() {
  const {metadata} = useDoc();
  let title;
  if (metadata.slug === '/') title = 'Documentation';
  else if (metadata.sourceDirName === 'fossil-record') title = `Fossil Record · ${metadata.title}`;

  return (
    <>
      <DocItemMetadata />
      {title && <PageMetadata title={title} />}
    </>
  );
}
