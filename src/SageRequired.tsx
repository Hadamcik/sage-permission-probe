import { useState } from 'react';
import { BrandFooter } from './components/BrandFooter';
import { ThemeSwitcher } from './components/ThemeSwitcher';

const APP_URL = 'https://sage-permission-probe.fancybudgie.com';

export function SageRequired() {
    const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

    async function copyAppUrl() {
        try {
            await navigator.clipboard.writeText(APP_URL);
            setCopyStatus('copied');
            window.setTimeout(() => setCopyStatus('idle'), 1800);
        } catch {
            setCopyStatus('error');
        }
    }

    return (
        <div className='app-frame'>
            <header className='app-header'>
                <div className='app-header__brand'>
                    <img src='/icon.png' alt='' aria-hidden='true' />
                    <span>Permission Probe</span>
                </div>
                <span className='app-header__divider' aria-hidden='true'>|</span>
                <a className='app-header__author' href='https://fancybudgie.com' target='_blank' rel='noreferrer' aria-label='by Fancy Budgie'>
                    <span>by Fancy Budgie</span><img src='/author-avatar.png' alt='' aria-hidden='true' />
                </a>
                <ThemeSwitcher />
            </header>

            <main className='sage-required'>
                <section className='sage-required__card'>
                    <div className='sage-required__icon'><img src='/sage-logo.png' alt='' aria-hidden='true' /></div>
                    <p className='eyebrow'>Sage runtime required</p>
                    <h1>Install Permission Probe in Sage</h1>
                    <p className='sage-required__lede'>
                        Test wallet permissions, network access, storage, and bridge behavior
                        from one focused workspace.
                    </p>
                    <div className='sage-required__install'>
                        <span className='sage-required__install-label'>Install this app URL</span>
                        <div className='sage-required__url-row'>
                            <a href={APP_URL}>{APP_URL}</a>
                            <button
                                type='button'
                                className='copy-button'
                                onClick={() => void copyAppUrl()}
                                aria-label='Copy Permission Probe app URL'
                                title='Copy app URL'
                            >
                                <span className='copy-icon' aria-hidden='true' />
                                <span>{copyStatus === 'copied' ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                        <p>Paste it into Sage to install the app and run the probes there.</p>
                        {copyStatus === 'error' ? (
                            <span className='copy-error' role='status'>Copy failed. Select the URL above instead.</span>
                        ) : null}
                    </div>
                </section>
            </main>
            <BrandFooter />
        </div>
    );
}
