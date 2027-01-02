import {type ReactNode, type SyntheticEvent, useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {animalModelImage, simulationPath} from '@site/src/data/animals';
import {habitatFor, hubSource, type BehaviorRow} from '../../data/certification';
import {screenCommand, STUDIES, type Study} from '../../data/studies';
import {DISCUSSIONS, GITHUB} from '@site/src/data/links';
import {useCertificationBoard} from './useCertificationBoard';
import styles from './styles.module.css';

const notebook =
  'https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/sb3_training.ipynb';
const habitats = {land: 'Land', marine: 'Marine', aerial: 'Aerial'};
function studyLabel(study: Study) {
  if (study.status === 'scripted') return 'Scripted trial';
  return study.habitat === 'land' ? 'Walking PPO screen' : 'Flight PPO screen';
}
const studyActions: Record<string, string> = {
  quetzalcoatlus_northropi: 'Train a gliding controller',
  stegosaurus_stenops: 'Train a walking controller',
};

const labels: Record<BehaviorRow['status'], string> = {
  certified: 'Certified',
  replicate: 'Needs replication',
  train: 'Ready to train',
  improve: 'Needs improvement',
  recertify: 'Needs recertification',
  blocked: 'Blocked',
  preview: 'Preview only',
  unknown: 'Unknown',
};

const instructions: Record<BehaviorRow['status'], string> = {
  certified: 'This behavior meets the current certification requirements in simulation.',
  replicate: 'Repeat the training with a different seed to check whether the result holds up.',
  train: 'The prerequisite has passed. There is no public result on record for the next behavior.',
  improve: 'Review the previous attempt and try to improve the controller’s performance on the test.',
  recertify: 'An earlier result no longer applies. Check the current model and test before repeating the run.',
  blocked: 'The prerequisite still needs a qualifying result. Check that behavior first.',
  preview: 'Compare the published preview with the current test and report what still needs verification.',
  unknown: 'There is no verified result on this board. Check with the team for unpublished work before starting a run.',
};

const actions = {
  review: 'Review',
  replicate: 'Replicate',
  train: 'Train',
  improve: 'Improve',
  recertify: 'Recertify',
};

function keyFor({model, stage}: BehaviorRow) {
  return [model.species, model.embodiment, stage.id].join('/');
}

function TaskDialog({
  status,
  title,
  close,
  children,
}: {
  status: string;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  // Native close events are queued. Clear the selection during the user
  // action, after restoring focus, so the next press can reopen the same task.
  function dismiss(event: SyntheticEvent) {
    event.preventDefault();
    dialog.current?.close();
    close();
  }
  return (
    <dialog ref={dialog} className={styles.detail} aria-labelledby="behavior-title" onCancel={dismiss} onClose={close}>
      <form method="dialog" onSubmit={dismiss}>
        <strong>{status}</strong>
        <button type="submit">Close</button>
      </form>
      <h3 id="behavior-title">{title}</h3>
      {children}
    </dialog>
  );
}

function BehaviorDetails({row, close}: {row: BehaviorRow; close: () => void}) {
  const {model, stage, status, passingSeeds, action} = row;
  const source = hubSource(row);
  const swimming = model.workflow === 'swim';
  const canTrain = action !== null && action !== 'review';
  const [screen, setScreen] = useState(swimming && !canTrain);
  const prerequisite = model.stages.find(s => s.id === stage.warmStartFrom);
  // Triceratops shows both models on one page. Its version query selects hardware sizes.
  const path = simulationPath({slug: model.species});
  const section = swimming
    ? '#movements'
    : model.species === 'triceratops_horridus'
      ? model.embodiment === 'robot'
        ? '#robot-movements'
        : '#movements'
      : '?version=' + model.embodiment + '#movements';
  return (
    <TaskDialog status={labels[status]} title={stage.title + ' · ' + model.name} close={close}>
      <p>{stage.description}</p>
      <dl>
        <div>
          <dt>{swimming ? 'Training seeds for replication' : 'Passing training seeds'}</dt>
          <dd>
            {passingSeeds === null
              ? `${stage.certificationSeeds} required · count unknown`
              : `${passingSeeds} of ${stage.certificationSeeds} required`}
          </dd>
        </div>
        <div>
          <dt>Prerequisite</dt>
          <dd>{prerequisite?.title ?? stage.warmStartFrom ?? 'None'}</dd>
        </div>
      </dl>
      <details>
        <summary>Pass criteria</summary>
        <p>{stage.passCriteria}</p>
      </details>
      <p>
        {status === 'train' && !prerequisite
          ? 'Start here. This is the first behavior in the curriculum.'
          : instructions[status]}
      </p>
      {swimming && (
        <p>
          The training catalog records the paired tests for swimming. One verified training seed unlocks the next
          behavior. Replication requires {stage.certificationSeeds} distinct passing seeds. An independent screen cannot
          unlock a stage.
        </p>
      )}
      {canTrain && (
        <p>Before training, ask in GitHub Discussions about unpublished work and access to any required checkpoint.</p>
      )}
      <div className={styles.resources}>
        {source && <a href={source}>Hugging Face record</a>}
        <Link to={path + section + '-' + stage.id}>{status === 'preview' ? 'View preview' : 'View simulations'}</Link>
        <Link to={'/docs/models/' + model.species + '/' + model.embodiment}>Model guide</Link>
        <a href={GITHUB + '/mesozoic-labs/blob/main/' + stage.configPath}>Training settings</a>
        <a href={DISCUSSIONS}>GitHub Discussions</a>
      </div>
      {(swimming || canTrain) && model.trainingNotebooks.includes('sb3_training') && (
        <>
          {swimming && canTrain && (
            <label className={styles.choice}>
              Run kind
              <select
                value={screen ? 'screen' : 'certify'}
                onChange={event => setScreen(event.target.value === 'screen')}
              >
                <option value="certify">Curriculum certification</option>
                <option value="screen">Independent PPO screen</option>
              </select>
            </label>
          )}
          {screen ? (
            <>
              <p>
                For an independent PPO screen, try one update in section 2 of the notebook. Select <code>screen</code>{' '}
                in GitHub Actions and leave the parent run blank.
              </p>
              <pre>{screenCommand(model, stage.id)}</pre>
            </>
          ) : (
            <>
              <p>In section 2 of the notebook, choose these settings and an unused training seed.</p>
              <pre>
                SPECIES = "{model.species}"{'\n'}EMBODIMENT = "{model.embodiment}"{'\n'}BEHAVIOR = "{stage.id}"{'\n'}
                RUN_KIND = "certify"
                {swimming && '\nMODE = "train"\nALGORITHM = "ppo"\nTRUNK_FROM = "auto"'}
              </pre>
              {swimming && prerequisite && (
                <p>
                  Keep the verified {prerequisite.title} run in the same log folder. Leave <code>CHECKPOINT_PATH</code>{' '}
                  blank. In GitHub Actions, set <code>parent_run</code> to the prerequisite’s Actions run ID.
                </p>
              )}
            </>
          )}
          <div className={styles.resources}>
            <TrainingLinks />
          </div>
        </>
      )}
    </TaskDialog>
  );
}

function TrainingLinks() {
  return (
    <>
      <a href={notebook}>Open training notebook in Colab</a>
      <Link to="/docs/getting-started/quick-start#train-with-github-actions">Train with GitHub Actions</Link>
    </>
  );
}

function StudyDetails({
  study,
  options,
  select,
  close,
}: {
  study: Study;
  options: Study[];
  select: (study: Study) => void;
  close: () => void;
}) {
  const inNotebook = study.status === 'training';
  return (
    <TaskDialog status={studyLabel(study) + ' · ' + habitats[study.habitat]} title={study.name} close={close}>
      {options.length > 1 ? (
        <label className={styles.choice}>
          Behavior
          <select
            value={study.stage}
            onChange={event => select(options.find(item => item.stage === event.target.value)!)}
          >
            {options.map(item => (
              <option key={item.stage} value={item.stage}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <strong>{study.title}</strong>
      )}
      <div aria-live="polite">
        <p>{study.task}</p>
        <p>
          {study.validationPassed !== undefined && (
            <strong>Recorded checks {study.validationPassed ? 'passed' : 'failed'}. </strong>
          )}
          {inNotebook ? 'This policy is evaluated independently.' : 'This movement follows a script.'} It does not count
          toward certification.
        </p>
        {inNotebook ? (
          <p>
            For one short PPO run, use these settings in section 2 of the training notebook. The default budget is{' '}
            {study.budget?.toLocaleString('en-US')} steps.
          </p>
        ) : (
          <p>Follow the study guide, then run this from the project root.</p>
        )}
        <pre>{study.command}</pre>
      </div>
      <div className={styles.resources}>
        {inNotebook && <TrainingLinks />}
        <Link to={simulationPath({slug: study.profile})}>View simulations</Link>
        <Link to={study.guide}>Study guide</Link>
        <a href={study.source}>Source</a>
        <a href={DISCUSSIONS}>GitHub Discussions</a>
      </div>
    </TaskDialog>
  );
}

function CertificationMatrix({rows, select}: {rows: BehaviorRow[]; select: (key: string) => void}) {
  const [status, setStatus] = useState('');
  const [embodiment, setEmbodiment] = useState('');
  const matches = rows.filter(
    row => (!status || status === row.status) && (!embodiment || embodiment === row.model.embodiment),
  );
  const models = Array.from(new Set(matches.map(row => row.model)));
  const stages = new Map(
    matches
      .map(({stage}) => stage)
      .sort((a, b) => a.position - b.position)
      .map(stage => [stage.id, stage.title]),
  );
  return (
    <>
      <div className={styles.filters}>
        <h3>Certification by behavior</h3>
        <label>
          Model
          <select value={embodiment} onChange={e => setEmbodiment(e.target.value)}>
            <option value="">All models</option>
            <option value="anatomical">Anatomical</option>
            <option value="robot">Robot</option>
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(labels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.summary}>
        <span role="status">
          {matches.length} of {rows.length} behaviors across {models.length} {models.length === 1 ? 'model' : 'models'}
        </span>
      </div>
      {matches.length === 0 ? (
        <p>No matching behaviors. Try another model or status.</p>
      ) : (
        <table className={styles.matrix} aria-label="Certification by model and behavior">
          <thead>
            <tr>
              <th scope="col">Species and model</th>
              {Array.from(stages, ([id, title]) => (
                <th scope="col" key={id}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {models.map(model => (
              <tr key={model.name}>
                <th scope="row">
                  {model.speciesName}
                  <small>
                    {habitats[habitatFor(model)]} · {model.embodiment}
                  </small>
                </th>
                {Array.from(stages.keys(), id => {
                  const row = matches.find(r => r.model === model && r.stage.id === id);
                  if (!row)
                    return (
                      <td key={id} className={styles.empty}>
                        —
                      </td>
                    );
                  return (
                    <td key={id}>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        data-state={row.status}
                        onClick={() => select(keyFor(row))}
                      >
                        <span className="sr-only">{model.name} </span>
                        <span className={styles.stage}>{row.stage.title}</span>
                        <span>
                          {labels[row.status]}
                          {row.passingSeeds !== null && (
                            <small>
                              {row.passingSeeds} / {row.stage.certificationSeeds} seeds
                            </small>
                          )}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function Task({image, name, title, open}: {image: string; name: string; title: string; open: () => void}) {
  return (
    <li>
      <button type="button" aria-haspopup="dialog" onClick={open}>
        <img src={image} alt="" loading="lazy" />
        <span>
          <span className={styles.taskTitle}>{title}</span>
          {name}
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </li>
  );
}

export default function CertificationBoard() {
  const {rows, checkedAt, loading, unavailable} = useCertificationBoard();
  const [habitat, setHabitat] = useState('');
  const [selection, select] = useState<string | Study>('');
  const selected = rows.find(row => keyFor(row) === selection);
  const showLand = !habitat || habitat === 'land';
  const visibleRows = rows.filter(row => !habitat || habitat === habitatFor(row.model));
  const tasks = visibleRows.filter((row): row is BehaviorRow & {action: keyof typeof actions} => row.action !== null);
  const groups = new Map<string, Study[]>();
  for (const study of STUDIES) {
    if (habitat && habitat !== study.habitat) continue;
    const group = groups.get(study.species) ?? [];
    group.push(study);
    groups.set(study.species, group);
  }
  const close = () => select('');
  const studyOptions = typeof selection === 'string' ? undefined : groups.get(selection.species);
  return (
    <section id="certification" tabIndex={-1} aria-labelledby="certification-title" className={styles.board}>
      <h2 id="certification-title">Behavior certification board</h2>
      <p>
        Select a behavior to see its test and prerequisites. For land models, we check public Hugging Face records.
        Swimming certification uses verified results from paired tests in the training catalog. Check with the team
        about unpublished work before training.
      </p>
      <div className={styles.filters}>
        <h3 id="ready-to-contribute">Ready to contribute</h3>
        <label>
          Habitat
          <select
            value={habitat}
            onChange={event => {
              // The dialog's native close event may still be queued.
              close();
              setHabitat(event.target.value);
            }}
          >
            <option value="">All habitats</option>
            {Object.entries(habitats).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div role="status">
        {showLand && loading && <p>Checking published land results…</p>}
        {showLand && unavailable && <p>Some land results are unavailable. The board may be incomplete.</p>}
        {visibleRows.length > 0 && !loading && !tasks.length && (
          <p>There are no confirmed certification or review tasks for this selection.</p>
        )}
      </div>
      <ul className={styles.tasks} role="list" aria-labelledby="ready-to-contribute">
        {tasks.map(row => (
          <Task
            key={keyFor(row)}
            name={row.model.name}
            image={animalModelImage(row.model)}
            title={actions[row.action] + ' ' + row.stage.title + (row.action === 'review' ? ' replay' : '')}
            open={() => select(keyFor(row))}
          />
        ))}
        {Array.from(groups.values(), ([first]) => (
          <Task
            key={first.species}
            name={first.name + ' · ' + habitats[first.habitat]}
            image={first.image}
            title={studyActions[first.species] ?? first.title}
            open={() => select(first)}
          />
        ))}
      </ul>
      {visibleRows.some(row => row.model.workflow === 'swim') && (
        <p>Open any swimming behavior to run a short PPO screen, including stages awaiting a prerequisite.</p>
      )}
      {visibleRows.length > 0 && <CertificationMatrix rows={visibleRows} select={select} />}
      {groups.size > 0 && (
        <section className={styles.studies} aria-labelledby="study-title">
          <h3 id="study-title">Independent PPO training and scripted trials</h3>
          <p>Run a screen for any behavior or repeat a scripted trial. Neither counts toward certification.</p>
          {Array.from(groups.values(), group => (
            <div key={group[0].species} className={styles.group}>
              <h4>
                {group[0].name}
                <small>{habitats[group[0].habitat]}</small>
              </h4>
              <div>
                {group.map(study => (
                  <button key={study.stage} type="button" aria-haspopup="dialog" onClick={() => select(study)}>
                    <span className="sr-only">{study.name} </span>
                    {study.title}
                    <small>{studyLabel(study)}</small>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {checkedAt && (
        <div className={styles.summary}>
          <a href="/certification-status.json" download>
            Download status (JSON)
          </a>
          <time dateTime={checkedAt}>Checked {checkedAt.slice(0, 16).replace('T', ' ')} UTC</time>
        </div>
      )}
      {selected && <BehaviorDetails key={keyFor(selected)} row={selected} close={close} />}
      {typeof selection !== 'string' && studyOptions && (
        <StudyDetails key={selection.species} study={selection} options={studyOptions} select={select} close={close} />
      )}
    </section>
  );
}
