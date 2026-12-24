import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import {usePluginData} from '@docusaurus/useGlobalData';
import type {Question} from './types';

/** Every question under /play, in order. New ones appear by themselves. */
export const useQuestions = () => usePluginData('play-pages') as Question[];

/** On an animal's own page: links to the questions about it, if there are any. */
export function PlayLinks() {
  const here = useLocation().pathname.replace(/\/$/, '');
  return useQuestions().filter(({page}) => page === here).map(({id, question}) => <Link key={id} to={`/play/${id}`}>{question}</Link>);
}
