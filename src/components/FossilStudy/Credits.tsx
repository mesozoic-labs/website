import keuppia from '@site/apps/playground/walkers/keuppia_levante/about.json';
import nanaimoteuthis from '@site/apps/playground/walkers/nanaimoteuthis_haggarti/about.json';
import quetzalcoatlus from '@site/apps/playground/walkers/quetzalcoatlus_northropi/about.json';
import stegosaurus from '@site/apps/playground/walkers/stegosaurus_stenops/about.json';
import triceratops from '@site/apps/playground/walkers/triceratops_horridus/about.json';
import tyrannosaurus from '@site/apps/playground/walkers/tyrannosaurus_rex/about.json';
import velociraptor from '@site/apps/playground/walkers/velociraptor_mongoliensis/about.json';
import type {Specimen} from './viewer';

const skins = 'https://github.com/mesozoic-labs/mesozoic-skins';
const smithsonian = 'https://3d.si.edu/object/3d/';
const cc0 = <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>;
const ccBy = <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>;
const reconstructions = {
  triceratops,
  stegosaurus,
  tyrannosaurus,
  velociraptor,
  quetzalcoatlus,
  keuppia,
  nanaimoteuthis,
};

const references = {
  triceratops: <>Based on the Smithsonian’s Hatcher scan ({cc0}). Repositioned bones, reconstructed skin and colors.</>,
  stegosaurus: (
    <>
      Adapted from{' '}
      <a href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0138352#sec146">
        Maidment, Brassey &amp; Barrett (2015, S1)
      </a>{' '}
      · {ccBy}. New pose, plates, skin and colors.
    </>
  ),
  tyrannosaurus: (
    <>
      Head shape adapted from <a href="https://doi.org/10.1038/s41598-017-02161-w">Gignac &amp; Erickson (2017)</a> ·{' '}
      {ccBy}.
    </>
  ),
  velociraptor: (
    <>
      Jaw profile based on <a href="https://doi.org/10.1206/748.1">Turner et al. (2012)</a>.
    </>
  ),
  quetzalcoatlus: (
    <>
      Wing measurements from <a href="https://doi.org/10.1371/journal.pone.0013982">Witton &amp; Habib (2010)</a>.
    </>
  ),
  keuppia: (
    <>
      Sucker sizes adapted from <a href="https://doi.org/10.1186/s13358-021-00241-z">Fuchs et al. (2021)</a> · {ccBy}.
    </>
  ),
  nanaimoteuthis: (
    <>
      Lower jaw measurements from <a href="https://doi.org/10.1126/science.aea6285">Ikegami et al. (2026)</a>.
    </>
  ),
};

export function PhotoCredit() {
  return (
    <>
      Houston Museum of Natural Science ·{' '}
      <a href="https://commons.wikimedia.org/wiki/File:Triceratops_Skin.jpg">Triceratops Skin, TheUltimateGrass</a> ·{' '}
      {cc0} · Resized and converted to WebP.
    </>
  );
}

export function Credit({specimen}: {specimen: Specimen}) {
  const mount = specimen === 'hatcher';
  const spike = specimen === 'spike';
  const id = mount
    ? 'triceratops-horridus-marsh-1889:d8c623be-4ebc-11ea-b77f-2e728ce88125'
    : '68adcbc1-84bc-4e3c-9f85-a08c81a5a820';
  return (
    <>
      {mount || spike ? (
        <>
          <a href={smithsonian + id}>
            Smithsonian National Museum of Natural History · {mount ? 'USNM PAL 500000' : 'USNM V6531'}
          </a>{' '}
          · {cc0}. New lighting and viewing angle.
        </>
      ) : (
        <ReconstructionCredit specimen={specimen} />
      )}{' '}
      <a href="/licenses/fossil-media.txt">Full credits and licenses</a>
    </>
  );
}

function ReconstructionCredit({specimen}: {specimen: keyof typeof reconstructions}) {
  const {skinCommit, sources, madeFrom} = reconstructions[specimen];
  const version = specimen === 'quetzalcoatlus' ? `experimental flight rig ${skinCommit.slice(0, 7)}` : madeFrom;
  return (
    <>
      <a href={sources.replace('/tree/main/', `/tree/${skinCommit}/`)}>Mesozoic Labs · {version}</a> ·{' '}
      <a href={`${skins}/blob/${skinCommit}/LICENSE`}>MIT (lab work only)</a>. {references[specimen]}
    </>
  );
}
