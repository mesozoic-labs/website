import {useEffect, useState} from 'react';
import catalog from '../../../labs-data.json';
import {ALL_MODELS} from '../../data/species';
import {assess, behaviorRows, readStatus, targets} from '../../data/certification';

const fallback = {
  rows: behaviorRows(targets(ALL_MODELS).map(target => assess(target, undefined))),
  checkedAt: null,
  unavailable: true,
};

export function useCertificationBoard(active = true) {
  const [result, setResult] = useState<ReturnType<typeof readStatus>>();
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let mounted = true;
    async function check() {
      try {
        const reply = await fetch('/certification-status.json', {signal: controller.signal, cache: 'no-cache'});
        const data = reply.ok ? readStatus(await reply.json(), ALL_MODELS, catalog.commit) : null;
        if (mounted) setResult(data);
      } catch {
        if (mounted) setResult(null);
      } finally {
        clearTimeout(timeout);
      }
    }
    void check();
    return () => {
      mounted = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [active]);
  return {
    ...(result ?? fallback),
    loading: result === undefined,
    unavailable: result === undefined ? false : (result?.unavailable ?? true),
  };
}
