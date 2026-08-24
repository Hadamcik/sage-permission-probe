import { BrandFooter } from './components/BrandFooter';
import { ThemeSwitcher } from './components/ThemeSwitcher';

export function SageRequired() {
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
                    <h1>Open Permission Probe in Sage</h1>
                    <p className='sage-required__lede'>
                        Test wallet permissions, network access, storage, and bridge behavior
                        from one focused workspace.
                    </p>
                    <div className='sage-required__notice'>
                        This utility needs the Sage runtime bridge before its probes can run.
                    </div>
                </section>
            </main>
            <BrandFooter />
        </div>
    );
}
