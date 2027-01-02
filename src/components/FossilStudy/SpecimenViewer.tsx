import {useEffect, useRef, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import type {Specimen, Viewer} from './viewer';
import styles from './styles.module.css';

const controls = [
  ['ArrowLeft', 'Rotate left', '↶', -0.35, 0, 1],
  ['ArrowRight', 'Rotate right', '↷', 0.35, 0, 1],
  ['ArrowUp', 'Tilt up', '↑', 0, 0.25, 1],
  ['ArrowDown', 'Tilt down', '↓', 0, -0.25, 1],
  ['-', 'Zoom out', '−', 0, 0, 0.8],
  ['+', 'Zoom in', '+', 0, 0, 1.25],
] as const;

interface Props {
  specimen: Specimen;
  alt: string;
  label: string;
  onPosterError?: () => void;
}

export function SpecimenViewer({specimen, alt, label, onPosterError}: Props) {
  const poster = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A server-rendered image can fail before React attaches its error handler.
    if (poster.current?.complete && !poster.current.naturalWidth) onPosterError?.();
  }, [onPosterError]);
  const isBrowser = useIsBrowser();
  const [state, setState] = useState<'poster' | 'loading' | 'ready' | 'error'>('poster');
  const active = state === 'ready';
  const open = active || state === 'loading';
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const drag = useRef({x: 0, y: 0});
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const {signal} = controller;
    async function start() {
      try {
        const {openViewer} = await import('./viewer');
        if (!host.current || signal.aborted) return;
        const instance = await openViewer(specimen, host.current, signal);
        if (signal.aborted) return instance.dispose();
        viewer.current = instance;
        setState('ready');
      } catch {
        if (!signal.aborted) setState('error');
      }
    }
    void start();
    return () => {
      controller.abort();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [open, specimen]);

  useEffect(() => {
    if (active && document.activeElement === toggle.current) host.current?.focus({preventScroll: true});
  }, [active]);

  return (
    <div
      onKeyDown={e => {
        if (!active) return;
        if (e.key === 'Escape') {
          setState('poster');
          toggle.current?.focus();
        }
      }}
    >
      <div className={styles.stage}>
        <div className={styles.frame} data-model={specimen}>
          <img
            ref={poster}
            onError={onPosterError}
            src={'/img/fossils/' + specimen + '.webp'}
            alt={alt}
            width={1440}
            height={720}
            hidden={active}
          />
          <div
            ref={host}
            className={styles.canvas}
            tabIndex={active ? 0 : undefined}
            role="group"
            aria-label={alt + '. Drag or use arrow keys to rotate. Use plus and minus to zoom.'}
            hidden={!active}
            onKeyDown={e => {
              if (e.altKey || e.ctrlKey || e.metaKey) return;
              const control = controls.find(([key]) => key === e.key);
              if (!control) return;
              e.preventDefault();
              viewer.current?.move(control[3], control[4], control[5]);
            }}
            onPointerDown={e => {
              if (!e.isPrimary) return;
              drag.current = {x: e.clientX, y: e.clientY};
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              viewer.current?.move((drag.current.x - e.clientX) * 0.01, (e.clientY - drag.current.y) * 0.01);
              drag.current = {x: e.clientX, y: e.clientY};
            }}
          />
        </div>
        <div className={styles.bar}>
          {active ? (
            <button type="button" onClick={() => viewer.current?.reset()}>
              Reset view
            </button>
          ) : (
            <span>{label}</span>
          )}
          {isBrowser && (
            <button type="button" ref={toggle} onClick={() => setState(open ? 'poster' : 'loading')}>
              {active ? 'Close 3D' : open ? 'Cancel' : 'Inspect in 3D'}
            </button>
          )}
        </div>
      </div>
      {active && (
        <div className={styles.controls}>
          {controls.map(([key, name, symbol, dx, dy, scale]) => (
            <button
              key={key}
              aria-label={name}
              title={name}
              type="button"
              onClick={() => viewer.current?.move(dx, dy, scale)}
            >
              {symbol}
            </button>
          ))}
        </div>
      )}
      <div role="status" className={styles.status}>
        {open
          ? active
            ? 'Drag to rotate or use the arrow keys.'
            : 'Loading 3D model…'
          : state === 'error'
            ? 'The 3D model couldn’t load. You can still explore the image and sources.'
            : null}
      </div>
    </div>
  );
}
