import {useEffect, useState} from 'react';
import catalog from '../../../labs-data.json';
import {ALL_MODELS} from '../../data/species';
import {STUDIES} from '../../data/studies';
import {assess, behaviorRows, readStatus, targets} from '../../data/certification';

const fallback = {
  rows: behaviorRows(targets(ALL_MODELS).map(target => assess(target, undefined))),
  checkedAt: null,
  unavailable: true,
};

export function useCertificationBoard() {
  const [result, setResult] = useState<ReturnType<typeof readStatus>>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let active = true;
    async function check() {
      try {
        const reply = await fetch('/certification-status.json', {signal: controller.signal, cache: 'no-cache'});
        const data = reply.ok ? readStatus(await reply.json(), ALL_MODELS, catalog.commit) : null;
        if (active) setResult(data);
      } catch {
        if (active) setResult(null);
      } finally {
        clearTimeout(timeout);
      }
    }
    void check();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);
  return {
    ...(result ?? fallback),
    studies: STUDIES,
    loading: result === undefined,
    unavailable: result === undefined ? false : (result?.unavailable ?? true),
  };
}
