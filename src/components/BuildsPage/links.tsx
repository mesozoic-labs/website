import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import {usePluginData} from '@docusaurus/useGlobalData';

interface Robots { address: string; robots: {id: string; name: string; animal?: string; toy?: string; guide: boolean}[] }

export const useBuilds = () => usePluginData('build-guides') as Robots;

/** On the page of an animal, or of the toy that is named: the way to the robot of it, if there is one or if one is planned. */
export function BuildLinks({toy}: {toy?: string}) {
  const {address, robots} = useBuilds(), here = useLocation().pathname.replace(/\/$/, '');
  return robots.filter(robot => toy ? robot.toy === toy : `/animals/${robot.animal}` === here).map(({id, name, guide}) => (
    <Link key={id} to={guide ? `${address}/${id}` : `${address}#${id}`}>{guide ? 'The real robot: what it will be, and how adults can build it' : `A real robot of the ${name} is planned`}</Link>
  ));
}
