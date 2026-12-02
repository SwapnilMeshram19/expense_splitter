import { useState } from 'react';

import { newId } from '@/lib/newId';

export interface RowId {
  /** The id to save with: the same on every call until renew(). */
  get(): string;
  /** Start a new row (after a successful save, on forms that add several). */
  renew(): void;
}

function createRowId(): RowId {
  let id: string | null = null;
  return {
    get: () => (id ??= newId()),
    renew: () => {
      id = null;
    },
  };
}

/**
 * The id of the row a form creates (expense, payment, group, member…), made once per form instead
 * of once per tap. If the connection drops after a save reached the server, tapping Save again
 * sends the same id: the server says it exists, and the store treats that as saved (no duplicate).
 * Shared by the Android app and the web app.
 */
export function useRowId(): RowId {
  // Made once per form; get/renew change only its own closure, never what renders.
  const [rowId] = useState(createRowId);
  return rowId;
}
