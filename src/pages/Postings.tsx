import { useReducer, useState } from 'react';
import PostingTable from '../components/PostingTable';
import EventStream from '../ledger/EventStream';
import { reducer } from '../ledger/reducer';
import type { StreamStatus } from '../ledger/types';

export default function Postings() {
  const [rows, dispatch] = useReducer(reducer, []);
  const [stream, setStream] = useState<StreamStatus>('connecting');
  const [filter, setFilter] = useState('');
  return <>
    <EventStream dispatch={dispatch} onStatus={setStream}/>
    <div className="page-title">
      <div><h1>Postings</h1><p>Monitor ledger transactions as they commit.</p></div>
      <div role="status" className={'connection ' + stream}>
        <span className="dot"/>
        {stream === 'live' ? 'Stream live' : stream === 'connecting' ? 'Connecting' : 'Reconnecting'}
      </div>
    </div>
    <section className="panel">
      <div className="panel-head">
        <div><h2>Transaction history</h2><p>Latest postings first</p></div>
        <label className="filter">Filter by account
          <input type="search" placeholder="Search account ID" value={filter}
            onChange={event => setFilter(event.target.value)}/>
        </label>
      </div>
      <PostingTable rows={rows} filter={filter}/>
    </section>
  </>;
}
