import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import SharePreview from '@site/src/components/SharePreview';
import {button, link, Ways} from '@site/src/components/FrontPage';
import styles from './styles.module.css';

interface ProjectPageProps {
  page: 'robot' | 'collaborate';
  title: string;
  description: string;
  label: string;
  heading: string;
  intro: string;
  primary: {text: string; href: string};
  secondary: {text: string; to: string};
  children: ReactNode;
}

const artwork = {
  robot: {name: 'leg', alt: 'Earlier hind leg design with a pair of hip motors, a knee motor and a rubber sole.'},
  collaborate: {
    name: 'head',
    alt: 'A model of the robot’s head, with orange eyes and an exposed frame, tilted to one side.',
  },
};

export default function ProjectPage({
  page,
  title,
  description,
  label,
  heading,
  intro,
  primary,
  secondary,
  children,
}: ProjectPageProps) {
  const {name, alt} = artwork[page];
  const image = useBaseUrl('/img/front/' + name);
  return (
    <Layout title={title} description={description}>
      <SharePreview page={page} />
      <main className={styles.page}>
        <header className={styles.hero}>
          <div className={styles.banner}>
            <div className={styles.copy}>
              <p className={styles.label}>{label}</p>
              <h1>{heading}</h1>
              <p className={styles.intro}>{intro}</p>
              <Ways>
                <Link className={button} to={primary.href}>
                  {primary.text}
                  <span className="sr-only"> (opens in new tab)</span>
                </Link>
                <Link className={link} to={secondary.to}>
                  {secondary.text}
                </Link>
              </Ways>
            </div>
            <img
              className={styles[name]}
              src={image + '.webp'}
              srcSet={`${image}.webp 1920w, ${image}-large.webp 2880w`}
              sizes="90vw"
              alt={alt}
            />
          </div>
        </header>
        <div className={styles.content}>{children}</div>
      </main>
    </Layout>
  );
}
