/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import AndroidFrame from './components/AndroidFrame';
import { getInitialEvents } from './utils';

export default function App() {
  const initialEvents = getInitialEvents();

  return (
    <div className="w-full min-h-screen bg-slate-100 dark:bg-zinc-950 flex flex-col justify-center items-center">
      <AndroidFrame initialEvents={initialEvents} />
    </div>
  );
}

