import {useState} from 'react';
import trial from '@site/src/data/studies/quetzalcoatlus_northropi/validation.json';
import styles from './styles.module.css';

const glide = trial.glide.samples;
const fall = trial.vacuum.samples;
type Sample = (typeof glide)[number];

const last = glide.length - 1;
const x = (seconds: number) => 74 + (406 * seconds) / glide[last].time_s;
const y = (metres: number) => 200 - 1.8 * metres;
const points = (samples: Sample[]) => samples.map(s => [x(s.time_s), y(s.altitude_m)].join(',')).join(' ');

function reading(sample: Sample) {
  return `${sample.altitude_m.toFixed(1)} m high, ${sample.forward_m.toFixed(1)} m forward`;
}

export default function GlideComparison() {
  const [index, setIndex] = useState(last);
  const time = glide[index].time_s;
  const position = x(time);
  const airborne = reading(glide[index]);
  const falling = reading(fall[index]);

  return (
    <figure className={styles.plot}>
      <svg aria-hidden="true" viewBox="0 0 500 240" fill="currentColor" fontSize="19">
        {[0, 50, 100].map(height => (
          <g key={height}>
            <text x="62" y={y(height) + 6} textAnchor="end">
              {height} m
            </text>
            <line x1="74" x2="480" y1={y(height)} y2={y(height)} stroke="var(--museum-rule)" />
          </g>
        ))}
        {glide
          .filter(s => Number.isInteger(s.time_s))
          .map(({time_s}) => (
            <text key={time_s} x={x(time_s)} y="229" textAnchor="middle">
              {time_s} s
            </text>
          ))}
        <line x1={position} x2={position} y1="10" y2="200" stroke="currentColor" />
        <g fill="none" stroke="currentColor" strokeWidth="3">
          <polyline points={points(glide)} />
          <polyline points={points(fall)} strokeDasharray="9 6" />
        </g>
        <rect x={position - 7} y={y(fall[index].altitude_m) - 7} width="14" height="14" />
        <circle
          cx={position}
          cy={y(glide[index].altitude_m)}
          r="6"
          stroke="currentColor"
          strokeWidth="3"
          fill="var(--museum-orange)"
        />
      </svg>
      <figcaption>
        <label>
          Elapsed time <strong aria-hidden="true">{time.toFixed(2)} s</strong>
          <input
            type="range"
            min={0}
            max={last}
            value={index}
            onChange={event => setIndex(event.target.valueAsNumber)}
            aria-valuetext={`${time.toFixed(2)} seconds. Glide at ${airborne}. Gravity alone at ${falling}.`}
          />
        </label>
        <div className={styles.readings}>
          <div>
            <strong>Glide</strong>
            {airborne}
          </div>
          <div>
            <strong>Gravity alone</strong>
            {falling}
          </div>
        </div>
      </figcaption>
    </figure>
  );
}
