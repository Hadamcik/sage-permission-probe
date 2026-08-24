import { PageShell } from '../components/PageShell';
import { Link } from 'react-router-dom';

const probes = [
    { to: '/bridge', number: '01', title: 'Bridge', copy: 'Confirm the Sage runtime handshake and app metadata.' },
    { to: '/network', number: '02', title: 'Network', copy: 'Inspect active network details and allowed requests.' },
    { to: '/websocket', number: '03', title: 'WebSocket', copy: 'Exercise live socket connections and message flow.' },
    { to: '/storage', number: '04', title: 'Storage', copy: 'Test cookies, local storage, and IndexedDB behavior.' },
    { to: '/wallet', number: '05', title: 'Wallet', copy: 'Preview and test XCH wallet permission requests.' },
    { to: '/permissions', number: '06', title: 'Permissions', copy: 'Compare requested, granted, and changing access.' },
    { to: '/chip0002', number: '07', title: 'CHIP-0002', copy: 'Probe wallet capabilities from keys through signing.' },
];

export function HomePage() {
    return (
        <PageShell
            title='Permission Probe'
            subtitle='A focused toolkit for testing the edges of the Sage app runtime.'
        >
            <div className='home-intro'>
                <p>
                    Choose a probe to inspect one integration surface at a time. Results and
                    runtime errors stay visible in the activity log below.
                </p>
                <span className='home-intro__badge'>7 test surfaces</span>
            </div>

            <div className='probe-grid'>
                {probes.map((probe) => (
                    <Link className='probe-card' to={probe.to} key={probe.to}>
                        <span className='probe-card__number'>{probe.number}</span>
                        <div>
                            <h2>{probe.title}</h2>
                            <p>{probe.copy}</p>
                        </div>
                        <span className='probe-card__arrow' aria-hidden='true'>↗</span>
                    </Link>
                ))}
            </div>
        </PageShell>
    );
}
