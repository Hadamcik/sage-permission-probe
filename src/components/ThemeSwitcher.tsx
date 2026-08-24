import { useEffect, useState } from 'react';

type Theme = 'auto' | 'light' | 'dark';

const choices: Array<{ value: Theme; label: string; symbol: string }> = [
    { value: 'auto', label: 'Auto theme', symbol: 'Auto' },
    { value: 'light', label: 'Light theme', symbol: '☼' },
    { value: 'dark', label: 'Dark theme', symbol: '☾' },
];

function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
}

export function ThemeSwitcher() {
    const [theme, setTheme] = useState<Theme>(() => {
        const saved = localStorage.getItem('permission-probe-theme');
        return saved === 'light' || saved === 'dark' ? saved : 'auto';
    });

    useEffect(() => {
        applyTheme(theme);
        if (theme === 'auto') localStorage.removeItem('permission-probe-theme');
        else localStorage.setItem('permission-probe-theme', theme);
    }, [theme]);

    return (
        <div className='theme-switcher' role='group' aria-label='Theme'>
            {choices.map((choice) => (
                <button
                    key={choice.value}
                    type='button'
                    aria-label={choice.label}
                    aria-pressed={theme === choice.value}
                    onClick={() => setTheme(choice.value)}
                >
                    {choice.symbol}
                </button>
            ))}
        </div>
    );
}
