import {useId, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

// Distances from environments/quetzalcoatlus_northropi/anatomical/assets/audit.json, using strip_model in audit.py.
const views = [
  {
    label: 'Skin only',
    count: 0,
    caption: 'The skin follows the shoulders. The visible membrane extends beyond the simplified wing panels.',
  },
  {
    label: '1 panel',
    count: 1,
    caption: 'One force per wing, 1.71 m from the shoulder. The model lost 6.392 m of height in four seconds.',
  },
  {
    label: '4 strips',
    count: 4,
    caption: 'Four forces per wing, one for each 1.2 m strip. The model lost 6.382 m of height in four seconds.',
  },
  {
    label: '8 strips',
    count: 8,
    caption: 'Eight forces per wing, one for each 0.6 m strip. The model lost 6.381 m of height in four seconds.',
  },
];

function Wing({count}: {count: number}) {
  // Dimensions in metres, measured from the midline. Each strip tapers linearly.
  const width = 4.8 / count;
  const chord = (i: number) => 1.4 - 1.3 * (i / count);
  return Array.from({length: count}, (_, i) => {
    const inner = 0.2 + i * width;
    const outer = inner + width;
    const root = chord(i);
    const tip = chord(i + 1);
    // Quarter-chord line at y = 0. Place the force at the spanwise area centroid.
    const center = inner + (width * (root + 2 * tip)) / (3 * (root + tip));
    const outline = `M${inner} ${-0.25 * root} L${outer} ${-0.25 * tip} v${tip} L${inner} ${0.75 * root} Z`;
    return (
      <g key={i}>
        <path d={outline} stroke="#101618" strokeWidth=".05" fill="#101618" fillOpacity=".35" />
        <path d={outline} stroke="white" strokeWidth=".02" fill="none" />
        <circle cx={center} cy="0" r=".09" fill="var(--museum-orange)" stroke="#101618" strokeWidth=".04" />
      </g>
    );
  });
}

export default function WingPanels() {
  const image = useBaseUrl('/img/animals/quetzalcoatlus_northropi-wings.webp');
  const group = useId();
  const [view, setView] = useState(views[1]);
  return (
    <figure className={styles.wings}>
      <fieldset>
        <legend>Air forces per wing</legend>
        {views.map(option => (
          <label key={option.count}>
            <input type="radio" name={group} checked={view === option} onChange={() => setView(option)} />
            {option.label}
          </label>
        ))}
      </fieldset>
      <div className={styles.overhead}>
        <img
          src={image}
          alt="Quetzalcoatlus from above, bill pointing up the page and both wings fully spread."
          width={1450}
          height={925}
          loading="lazy"
        />
        {view.count > 0 && (
          <svg aria-hidden="true" viewBox="-5.8 -4.5 11.6 7.4">
            <Wing count={view.count} />
            <g transform="scale(-1 1)">
              <Wing count={view.count} />
            </g>
          </svg>
        )}
      </div>
      <figcaption aria-live="polite">{view.caption}</figcaption>
    </figure>
  );
}
