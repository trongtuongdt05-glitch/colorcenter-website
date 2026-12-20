'use client';

import { useLinkStatus } from 'next/link';

export function TabPending() {
  const {pending} = useLinkStatus();
  return <span className="crm-tab-pending" data-pending={pending} aria-hidden="true"/>;
}
