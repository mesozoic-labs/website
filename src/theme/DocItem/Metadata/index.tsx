import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {PageMetadata} from '@docusaurus/theme-common';
import DocItemMetadata from '@theme-original/DocItem/Metadata';

// Keep document headings, sidebar labels and pagination independent of the tab title.
export default function DocMetadata() {
  const {metadata} = useDoc();

  return (
    <>
      <DocItemMetadata />
      {metadata.slug === '/' && <PageMetadata title="Documentation" />}
    </>
  );
}
