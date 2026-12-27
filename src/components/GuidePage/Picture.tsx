import {useEffect, useRef, useState, type ComponentProps} from 'react';
import {createPortal} from 'react-dom';
import styles from './styles.module.css';

/** A picture of a guide opens large. */
export function Picture(props: ComponentProps<'img'>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.picture} aria-label={`Open the picture large: ${props.alt}`} onClick={() => setOpen(true)}>
        <img {...props} loading="lazy" decoding="async" />
      </button>
      {/* Not here but at the end of the page: a dialog inside a paragraph would end the paragraph. */}
      {open && createPortal(<Large {...props} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Large({src, alt, width, height, onClose}: ComponentProps<'img'> & {onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className={styles.large} aria-label={alt} onClose={onClose}>
      <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      <div className={styles.scroll} tabIndex={0}><img src={src} alt={alt} width={width} height={height} /></div>
    </dialog>
  );
}
