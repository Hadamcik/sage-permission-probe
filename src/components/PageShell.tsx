import { NavLink } from 'react-router-dom';
import { LogPanel } from './LogPanel';
import { ThemeSwitcher } from './ThemeSwitcher';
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
    return (
        <div className='app-frame'>
            <header className='app-header'>
                <NavLink className='app-header__brand' to='/'>
                    <img src='/icon.png' alt='' aria-hidden='true' />
                    <span>Permission Probe</span>
                </NavLink>
                <span className='app-header__divider' aria-hidden='true'>|</span>
                <a className='app-header__author' href='https://fancybudgie.com' target='_blank' rel='noreferrer' aria-label='by Fancy Budgie'>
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
