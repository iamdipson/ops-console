import { useCallback, useState } from 'react';
import DeadLetterPanel from '../components/DeadLetterPanel';
import ErrorBoundary from '../components/ErrorBoundary';
import Toast from '../components/Toast';
import type { Notice } from '../components/Toast';

export default function DeadLetters() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  return <>
    <div className="page-title"><div><h1>Dead letters</h1><p>Review and retry messages that could not be delivered.</p></div></div>
    <ErrorBoundary name="Dead-letter queue"><DeadLetterPanel notify={(message, error) => setNotice({ message, error })}/></ErrorBoundary>
    <Toast notice={notice} dismiss={dismiss}/>
  </>;
}
