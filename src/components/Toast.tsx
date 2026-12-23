import { useEffect } from 'react';
export type Notice = { message: string; error: boolean };
export default function Toast({ notice, dismiss }: { notice: Notice | null; dismiss: () => void }) {
  useEffect(() => {
    if (!notice || notice.error) return;
    const timeout = setTimeout(dismiss, 5000);
    return () => clearTimeout(timeout);
  }, [notice, dismiss]);
  return notice && <div className={'toast ' + (notice.error ? 'error' : '')} role={notice.error ? 'alert' : 'status'}>
    <span>{notice.message}</span><button aria-label="Dismiss notification" onClick={dismiss}>×</button>
  </div>;
}
