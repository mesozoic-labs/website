// Key each account by the exact release digest in latest.json. A new episode
// for the same behavior must never inherit a previous recording's description.
export const replayDescriptions: Record<
  string,
  {
    description: string;
    dashboardSummary?: string;
  }
> = {};
