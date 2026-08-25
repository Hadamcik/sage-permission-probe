import { NavLink } from 'react-router-dom';
import { formatSageError } from 'sage-app-sdk';
import { LogPanel } from './LogPanel';
import { ThemeSwitcher } from './ThemeSwitcher';
import { addLog } from '../lib/logStore';
import { openExternalUrl } from '../lib/openExternalUrl';
import type { ReactNode } from 'react';

const navItems = [
    ['/', 'Home'],
    ['/bridge', 'Bridge'],
    ['/network', 'Network'],
    ['/websocket', 'WebSocket'],
    ['/storage', 'Storage'],
    ['/wallet', 'Wallet'],
    ['/permissions', 'Permissions'],
    ['/chip0002', 'CHIP-0002'],
] as const;

export function PageShell(props: {
    title: string;
    subtitle?: string;
    children: ReactNode;
}) {
    async function openFancyBudgie() {
        try {
            const result = await openExternalUrl('https://fancybudgie.com');
            addLog(`environment.openExternalUrl: SUCCESS ${JSON.stringify(result)}`, 'ok');
        } catch (error) {
            addLog(`environment.openExternalUrl: FAIL ${formatSageError(error)}`, 'fail');
        }
    }

    return (
        <div className='app-frame'>
            <header className='app-header'>
                <NavLink className='app-header__brand' to='/'>
                    <img src='/icon.png' alt='' aria-hidden='true' />
                    <span>Permission Probe</span>
                </NavLink>
                <span className='app-header__divider' aria-hidden='true'>|</span>
                <a
                    className='app-header__author'
                    href='https://fancybudgie.com'
                    aria-label='Open Fancy Budgie in your browser'
                    onClick={(event) => {
                        event.preventDefault();
                        void openFancyBudgie();
                    }}
                >
                    <span>by Fancy Budgie</span><img src='/author-avatar.png' alt='' aria-hidden='true' />
                </a>
                <ThemeSwitcher />
            </header>

            <nav className='probe-nav' aria-label='Probe sections'>
                {navItems.map(([to, label]) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) => isActive ? 'probe-nav__link is-active' : 'probe-nav__link'}
                    >
                        {label}
                    </NavLink>
                ))}
            </nav>

            <main className='app-main'>
                <div className='page-heading'>
                    <div>
                        <p className='eyebrow'>Sage test surface</p>
                        <h1>{props.title}</h1>
                    </div>
                    {props.subtitle ? <p className='page-heading__subtitle'>{props.subtitle}</p> : null}
                </div>

                <section className='probe-surface'>{props.children}</section>

                <section className='log-section' aria-labelledby='activity-log-heading'>
                    <div className='section-heading'>
                        <h2 id='activity-log-heading'>Activity log</h2>
                        <span>Live runtime output</span>
                    </div>
                    <LogPanel />
                </section>
            </main>

        </div>
    );
}
