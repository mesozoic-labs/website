import stegosaurus from '@site/apps/playground/walkers/stegosaurus_stenops/about.json';
import triceratops from '@site/apps/playground/walkers/triceratops_horridus/about.json';
import type {Specimen} from './viewer';

const skins = 'https://github.com/mesozoic-labs/mesozoic-skins';
const smithsonian = 'https://3d.si.edu/object/3d/';
const cc0 = <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>;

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
  const stego = specimen === 'stegosaurus';
  const skin = stego ? stegosaurus : triceratops;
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
        <>
          <a href={`${skins}/tree/${skin.skinCommit}/${stego ? 'stegosaurus_stenops' : 'triceratops_horridus'}/sculpt`}>
            Mesozoic Labs · {skin.madeFrom}
          </a>{' '}
          · <a href={`${skins}/blob/${skin.skinCommit}/LICENSE`}>MIT</a>.
          {stego ? (
            <>
              {' '}
              Adapted from{' '}
              <a href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0138352#sec146">
                Maidment, Brassey &amp; Barrett (2015, S1)
              </a>{' '}
              · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. New pose, plates, skin and colors.
            </>
          ) : (
            <> Based on the Smithsonian’s Hatcher scan ({cc0}). Repositioned bones, reconstructed skin and colors.</>
          )}
        </>
      )}{' '}
      <a href="/licenses/fossil-media.txt">Full credits and licenses</a>
    </>
  );
}
