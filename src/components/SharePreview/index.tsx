import {PageMetadata} from '@docusaurus/theme-common';

// scripts/front-pictures.mjs makes these pictures.
const descriptions = {
  home: 'A Triceratops in a misty floodplain. Its front half is a living animal and its rear half is a robot with metal legs.',
  triceratops: 'The small Triceratops robot in front of the living animal, which is many times larger.',
  robot: 'An early design of the Triceratops robot’s hind leg, with three motors and a dark sole.',
  timeline: 'Design of a test table: a motor presses a lever against a force sensor behind a clear sheet.',
  collaborate: 'Design of the robot’s head without its skin: gray plates, small motors and two large orange eyes.',
  brachiosaurus: 'Brachiosaurus in its reconstructed standing pose, with four supporting legs and an elevated neck.',
};

/** The picture that appears when someone shares a link to this page. */
function ShareImage({image, alt}: {image: string; alt: string}) {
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
