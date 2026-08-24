import { useEffect, useState } from 'react';
import { clearLogs, subscribeLogs, type LogEntry } from '../lib/logStore';

function formatTime(ts: number) {
    return new Date(ts).toLocaleTimeString();
}

export function LogPanel() {
    const [entries, setEntries] = useState<LogEntry[]>([]);

    useEffect(() => {
        return subscribeLogs(setEntries);
    }, []);

    return (
        <div className='log-panel'>
            <div className='log-panel__toolbar'>
                <span className='log-panel__status'><span aria-hidden='true' /> Listening</span>
                <button onClick={clearLogs}>Clear log</button>
            </div>

            {entries.length === 0 ? (
                <div className='log-panel__empty'>Run a probe to see its output here.</div>
            ) : (
                entries.map((entry) => (
                    <div
                        className='log-panel__entry'
                        key={entry.id}
                        style={{
                            color:
                                entry.kind === 'ok'
                                    ? '#73e2a7'
                                    : entry.kind === 'fail'
                                        ? '#ff8f8f'
                                        : '#f7f4e9',
                        }}
                    >
                        [{formatTime(entry.ts)}] {entry.message}
                    </div>
                ))
            )}
        </div>
    );
}
