import {PageMetadata} from '@docusaurus/theme-common';

const descriptions = {
  home: 'November 22 simulation of the current Triceratops robot standing on rounded capsule feet. Its frill is 60 cm high.',
  triceratops: 'The 60 cm Triceratops robot with rounded capsule feet, standing in the November 22 simulation still.',
  timeline: 'The earlier roll-ankle Triceratops in a simulated walking trial. The next planned hardware test measures two of its motors.',
  collaborate: 'An anatomical Brachiosaurus model for a proposed review of its fossil evidence and reconstruction.',
  brachiosaurus: 'Brachiosaurus in its reconstructed standing pose, with four supporting legs and an elevated neck.',
};

/** The picture that appears when someone shares a link to this page. */
export function ShareImage({image, alt}: {image: string; alt: string}) {
  return (
    <PageMetadata image={image}>
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={alt} />
      <meta name="twitter:image:alt" content={alt} />
      <meta name="twitter:card" content="summary_large_image" />
    </PageMetadata>
  );
}

export default function SharePreview({page}: {page: keyof typeof descriptions}) {
  return <ShareImage image={`/img/share/${page}.jpg`} alt={descriptions[page]} />;
}
