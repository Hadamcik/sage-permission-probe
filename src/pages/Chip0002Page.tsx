import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
    formatSageError,
    hasSageBridge,
    type UserBridgeCapability,
    type WalletAssetCoinType,
    type WalletGetAssetCoinsParams,
    type WalletSendTransactionSpendBundle,
    type WalletSignCoinSpend,
} from '@sage-app/sdk';
import { PageShell } from '../components/PageShell';
import { useSageClient } from '../hooks/useSageClient';
import { addLog } from '../lib/logStore';

const CHIP0002_CAPABILITIES = [
    'wallet.get_public_keys',
    'wallet.filter_unlocked_coins',
    'wallet.get_asset_coins',
    'wallet.get_asset_balance',
    'wallet.sign_coin_spends',
    'wallet.sign_message',
    'wallet.send_transaction',
] as const satisfies readonly UserBridgeCapability[];

const SAMPLE_COIN_SPENDS: WalletSignCoinSpend[] = [
    {
        coin: {
            parent_coin_info: '00'.repeat(32),
            puzzle_hash: '00'.repeat(32),
            amount: '1',
        },
        puzzle_reveal: '80',
        solution: '80',
    },
];

const EMPTY_SPEND_BUNDLE: WalletSendTransactionSpendBundle = {
    coin_spends: [],
    aggregated_signature: 'c0'.repeat(96),
};

type ProbeResult = {
    kind: 'ok' | 'fail';
    value: string;
};

function panelStyle(): CSSProperties {
    return {
        display: 'grid',
        gap: 12,
        padding: 16,
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 12,
        background: 'rgba(255,255,255,0.015)',
    };
}

function fieldStyle(): CSSProperties {
    return {
        display: 'grid',
        gap: 6,
    };
}

function buttonsStyle(): CSSProperties {
    return {
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap',
    };
}

function resultStyle(kind: ProbeResult['kind']): CSSProperties {
    return {
        margin: 0,
        padding: 10,
        maxHeight: 280,
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        borderRadius: 8,
        background: '#0b0e13',
        color: kind === 'ok' ? '#73e2a7' : '#ff8f8f',
    };
}

function parseJson<T>(label: string, value: string): T {
    try {
        return JSON.parse(value) as T;
    } catch (error) {
        throw new Error(`${label} is not valid JSON: ${formatSageError(error)}`);
    }
}

function parseOptionalU32(label: string, value: string): number | undefined {
    if (!value.trim()) return undefined;

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 0xffff_ffff) {
        throw new Error(`${label} must be an integer between 0 and 4294967295`);
    }

    return parsed;
}

function splitLines(value: string): string[] {
    return value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
}

function ProbeSection(props: {
    title: string;
    method: string;
    capability: UserBridgeCapability;
    granted: boolean;
    result?: ProbeResult;
    children: ReactNode;
}) {
    return (
        <section style={panelStyle()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 19 }}>{props.title}</h2>
                    <code>{props.method}</code>
                </div>
                <div style={{ color: props.granted ? '#73e2a7' : '#ffcf70' }}>
                    {props.granted ? 'capability granted' : `not granted: ${props.capability}`}
                </div>
            </div>
            {props.children}
            {props.result ? <pre style={resultStyle(props.result.kind)}>{props.result.value}</pre> : null}
        </section>
    );
}

export function Chip0002Page() {
    const sage = useSageClient();
    const [grantedCapabilities, setGrantedCapabilities] = useState<UserBridgeCapability[]>([]);
    const [requestingCapability, setRequestingCapability] = useState<UserBridgeCapability | null>(null);
    const [results, setResults] = useState<Record<string, ProbeResult>>({});

    const [keyLimit, setKeyLimit] = useState('10');
    const [keyOffset, setKeyOffset] = useState('0');
    const [keyHardened, setKeyHardened] = useState(false);
    const [publicKeys, setPublicKeys] = useState<string[]>([]);

    const [coinNamesText, setCoinNamesText] = useState('');
    const [assetType, setAssetType] = useState<'' | WalletAssetCoinType>('');
    const [assetId, setAssetId] = useState('');
    const [includeLocked, setIncludeLocked] = useState(true);
    const [assetOffset, setAssetOffset] = useState('0');
    const [assetLimit, setAssetLimit] = useState('10');

    const [messagePublicKey, setMessagePublicKey] = useState('');
    const [message, setMessage] = useState('Permission Probe says hello');

    const [coinSpendsText, setCoinSpendsText] = useState(
        JSON.stringify(SAMPLE_COIN_SPENDS, null, 2),
    );
    const [partialSign, setPartialSign] = useState(false);
    const [spendBundleText, setSpendBundleText] = useState(
        JSON.stringify(EMPTY_SPEND_BUNDLE, null, 2),
    );

    const granted = useMemo(
        () => new Set<UserBridgeCapability>(grantedCapabilities),
        [grantedCapabilities],
    );

    function setProbeResult(name: string, kind: ProbeResult['kind'], value: unknown) {
        const rendered = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
        setResults((current) => ({ ...current, [name]: { kind, value: rendered } }));
    }

    async function runProbe<T>(name: string, fn: () => Promise<T>): Promise<T | undefined> {
        addLog(`${name}: START`, 'info');

        try {
            const result = await fn();
            setProbeResult(name, 'ok', result);
            addLog(`${name}: SUCCESS ${JSON.stringify(result, null, 2)}`, 'ok');
            return result;
        } catch (error) {
            const rendered = formatSageError(error);
            setProbeResult(name, 'fail', rendered);
            addLog(`${name}: FAIL ${rendered}`, 'fail');
            return undefined;
        }
    }

    async function refreshCapabilities() {
        const capabilities = await runProbe('chip0002.capabilities', async () => {
            return await sage.app.getCapabilities();
        });

        if (capabilities) {
            setGrantedCapabilities(capabilities as UserBridgeCapability[]);
        }
    }

    async function requestCapability(capability: UserBridgeCapability) {
        setRequestingCapability(capability);
        try {
            const result = await runProbe(`requestCapabilityGrant(${capability})`, async () => {
                return await sage.app.requestCapabilityGrant({ capability });
            });
            if (result) setGrantedCapabilities(result.fullGrantedCapabilities);
        } finally {
            setRequestingCapability(null);
        }
    }

    function assetParams(overrides: Partial<WalletGetAssetCoinsParams> = {}): WalletGetAssetCoinsParams {
        return {
            type: assetType || undefined,
            assetId: assetId.trim() || undefined,
            includedLocked: includeLocked,
            offset: parseOptionalU32('Asset offset', assetOffset),
            limit: parseOptionalU32('Asset limit', assetLimit),
            ...overrides,
        };
    }

    function parseCoinSpends(): WalletSignCoinSpend[] {
        const parsed = parseJson<unknown>('Coin spends', coinSpendsText);
        if (!Array.isArray(parsed)) throw new Error('Coin spends JSON must be an array');
        return parsed as WalletSignCoinSpend[];
    }

    async function signCoinSpendsForProbe(overridePartial?: boolean) {
        const coinSpends = parseCoinSpends();
        const result = await sage.wallet.signCoinSpends({
            coinSpends,
            partialSign: overridePartial ?? partialSign,
        });

        setSpendBundleText(JSON.stringify({
            coin_spends: coinSpends,
            aggregated_signature: result,
        } satisfies WalletSendTransactionSpendBundle, null, 2));

        return result;
    }

    useEffect(() => {
        void sage.app.getCapabilities().then((capabilities) => {
            setGrantedCapabilities(capabilities as UserBridgeCapability[]);
            addLog(`chip0002.capabilities: SUCCESS ${JSON.stringify(capabilities, null, 2)}`, 'ok');
        }).catch((error: unknown) => {
            addLog(`chip0002.capabilities: FAIL ${formatSageError(error)}`, 'fail');
        });

        return sage.app.onGrantedCapabilitiesChange((event) => {
            setGrantedCapabilities(event.full);
            addLog(`chip0002.capabilities.changed: ${JSON.stringify(event, null, 2)}`, 'info');
        });
    }, [sage.app]);

    return (
        <PageShell
            title='CHIP-0002 Probe Matrix'
            subtitle='Exercise successful, boundary, rejected-approval, malformed, and unauthorized calls for every added method.'
        >
            <div style={{ display: 'grid', gap: 16 }}>
                <section style={panelStyle()}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                            <h2 style={{ margin: 0, fontSize: 19 }}>Capabilities</h2>
                            <div style={{ color: '#9aa4b2' }}>
                                Calls remain enabled without grants so authorization failures can be tested.
                            </div>
                        </div>
                        <button onClick={() => void refreshCapabilities()}>refresh grants</button>
                    </div>
                    <div style={buttonsStyle()}>
                        {CHIP0002_CAPABILITIES.map((capability) => {
                            const isGranted = granted.has(capability);
                            const busy = requestingCapability === capability;
                            return (
                                <button
                                    key={capability}
                                    disabled={isGranted || busy}
                                    onClick={() => void requestCapability(capability)}
                                >
                                    {isGranted ? `✓ ${capability}` : busy ? `requesting ${capability}` : `request ${capability}`}
                                </button>
                            );
                        })}
                    </div>
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                        {JSON.stringify(grantedCapabilities, null, 2)}
                    </pre>
                </section>

                <ProbeSection
                    title='Public keys'
                    method='wallet.getPublicKeys'
                    capability='wallet.get_public_keys'
                    granted={granted.has('wallet.get_public_keys')}
                    result={results['wallet.getPublicKeys']}
                >
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                        <label style={fieldStyle()}><span>Offset</span><input value={keyOffset} onChange={(event) => setKeyOffset(event.target.value)} /></label>
                        <label style={fieldStyle()}><span>Limit</span><input value={keyLimit} onChange={(event) => setKeyLimit(event.target.value)} /></label>
                        <label style={{ ...fieldStyle(), alignContent: 'end' }}><span>Hardened</span><input type='checkbox' checked={keyHardened} onChange={(event) => setKeyHardened(event.target.checked)} /></label>
                    </div>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.getPublicKeys', async () => {
                            const keys = await sage.wallet.getPublicKeys();
                            setPublicKeys(keys);
                            if (keys[0]) setMessagePublicKey(keys[0]);
                            return keys;
                        })}>defaults</button>
                        <button onClick={() => void runProbe('wallet.getPublicKeys', async () => {
                            const keys = await sage.wallet.getPublicKeys({
                                offset: parseOptionalU32('Key offset', keyOffset),
                                limit: parseOptionalU32('Key limit', keyLimit),
                                hardened: keyHardened,
                            });
                            setPublicKeys(keys);
                            if (keys[0]) setMessagePublicKey(keys[0]);
                            return keys;
                        })}>custom page</button>
                        <button onClick={() => void runProbe('wallet.getPublicKeys', () => sage.wallet.getPublicKeys({ offset: 0, limit: 3, hardened: true }))}>hardened first 3</button>
                        <button onClick={() => void runProbe('wallet.getPublicKeys', () => sage.wallet.getPublicKeys({ offset: 0, limit: 0 }))}>zero limit boundary</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Unlocked coin filter'
                    method='wallet.filterUnlockedCoins'
                    capability='wallet.filter_unlocked_coins'
                    granted={granted.has('wallet.filter_unlocked_coins')}
                    result={results['wallet.filterUnlockedCoins']}
                >
                    <label style={fieldStyle()}>
                        <span>Coin IDs, one per line</span>
                        <textarea rows={5} value={coinNamesText} onChange={(event) => setCoinNamesText(event.target.value)} placeholder='64-character coin ID' />
                    </label>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.filterUnlockedCoins', () => sage.wallet.filterUnlockedCoins({ coinNames: splitLines(coinNamesText) }))}>custom IDs</button>
                        <button onClick={() => void runProbe('wallet.filterUnlockedCoins', () => sage.wallet.filterUnlockedCoins({ coinNames: [] }))}>empty list (expected failure)</button>
                        <button onClick={() => void runProbe('wallet.filterUnlockedCoins', () => sage.wallet.filterUnlockedCoins({ coinNames: ['not-a-coin-id'] }))}>malformed ID</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Asset coins'
                    method='wallet.getAssetCoins'
                    capability='wallet.get_asset_coins'
                    granted={granted.has('wallet.get_asset_coins')}
                    result={results['wallet.getAssetCoins']}
                >
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                        <label style={fieldStyle()}>
                            <span>Type (blank = XCH)</span>
                            <select value={assetType} onChange={(event) => setAssetType(event.target.value as '' | WalletAssetCoinType)}>
                                <option value=''>XCH</option><option value='cat'>CAT</option><option value='did'>DID</option><option value='nft'>NFT</option>
                            </select>
                        </label>
                        <label style={fieldStyle()}><span>Asset ID</span><input value={assetId} onChange={(event) => setAssetId(event.target.value)} /></label>
                        <label style={fieldStyle()}><span>Offset</span><input value={assetOffset} onChange={(event) => setAssetOffset(event.target.value)} /></label>
                        <label style={fieldStyle()}><span>Limit</span><input value={assetLimit} onChange={(event) => setAssetLimit(event.target.value)} /></label>
                        <label style={{ ...fieldStyle(), alignContent: 'end' }}><span>Include locked</span><input type='checkbox' checked={includeLocked} onChange={(event) => setIncludeLocked(event.target.checked)} /></label>
                    </div>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', async () => {
                            const coins = await sage.wallet.getAssetCoins(assetParams());
                            setCoinNamesText(coins.map((coin) => coin.coinName).join('\n'));
                            return coins;
                        })}>custom query + copy IDs</button>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', () => sage.wallet.getAssetCoins({ includedLocked: false, offset: 0, limit: 10 }))}>spendable XCH</button>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', () => sage.wallet.getAssetCoins({ includedLocked: true, offset: 0, limit: 10 }))}>all XCH</button>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', () => sage.wallet.getAssetCoins({ type: 'did', offset: 0, limit: 10 }))}>DIDs</button>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', () => sage.wallet.getAssetCoins({ type: 'nft', offset: 0, limit: 10 }))}>NFTs</button>
                        <button onClick={() => void runProbe('wallet.getAssetCoins', () => sage.wallet.getAssetCoins({ type: 'cat', offset: 0, limit: 10 }))}>CAT without asset ID (expected failure)</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Asset balance'
                    method='wallet.getAssetBalance'
                    capability='wallet.get_asset_balance'
                    granted={granted.has('wallet.get_asset_balance')}
                    result={results['wallet.getAssetBalance']}
                >
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.getAssetBalance', () => sage.wallet.getAssetBalance({ type: assetType || undefined, assetId: assetId.trim() || undefined }))}>current selector</button>
                        <button onClick={() => void runProbe('wallet.getAssetBalance', () => sage.wallet.getAssetBalance({}))}>XCH</button>
                        <button onClick={() => void runProbe('wallet.getAssetBalance', () => sage.wallet.getAssetBalance({ type: 'did' }))}>DID</button>
                        <button onClick={() => void runProbe('wallet.getAssetBalance', () => sage.wallet.getAssetBalance({ type: 'nft' }))}>NFT</button>
                        <button onClick={() => void runProbe('wallet.getAssetBalance', () => sage.wallet.getAssetBalance({ type: 'cat' }))}>CAT without asset ID (expected failure)</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Message signing'
                    method='wallet.signMessage'
                    capability='wallet.sign_message'
                    granted={granted.has('wallet.sign_message')}
                    result={results['wallet.signMessage']}
                >
                    <label style={fieldStyle()}><span>Public key</span><input value={messagePublicKey} onChange={(event) => setMessagePublicKey(event.target.value)} placeholder={publicKeys[0] ?? 'Fetch public keys or paste one'} /></label>
                    <label style={fieldStyle()}><span>Message (plain text or hex)</span><textarea rows={4} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
                    <div style={{ color: '#9aa4b2' }}>Approve for success, reject to exercise the approval-denied path.</div>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.signMessage', () => sage.wallet.signMessage({ publicKey: messagePublicKey, message }))}>custom message</button>
                        <button onClick={() => void runProbe('wallet.signMessage', () => sage.wallet.signMessage({ publicKey: messagePublicKey, message: 'Permission Probe UTF-8 ✓' }))}>UTF-8</button>
                        <button onClick={() => void runProbe('wallet.signMessage', () => sage.wallet.signMessage({ publicKey: messagePublicKey, message: '0x5065726d697373696f6e2050726f6265' }))}>0x hex</button>
                        <button onClick={() => void runProbe('wallet.signMessage', () => sage.wallet.signMessage({ publicKey: messagePublicKey, message: '' }))}>empty message</button>
                        <button onClick={() => void runProbe('wallet.signMessage', () => sage.wallet.signMessage({ publicKey: 'not-a-public-key', message }))}>invalid public key</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Coin-spend signing'
                    method='wallet.signCoinSpends'
                    capability='wallet.sign_coin_spends'
                    granted={granted.has('wallet.sign_coin_spends')}
                    result={results['wallet.signCoinSpends']}
                >
                    <label style={fieldStyle()}><span>Coin spends JSON array</span><textarea rows={16} value={coinSpendsText} onChange={(event) => setCoinSpendsText(event.target.value)} /></label>
                    <label style={{ ...fieldStyle(), justifyContent: 'start' }}><span>Partial sign</span><input type='checkbox' checked={partialSign} onChange={(event) => setPartialSign(event.target.checked)} /></label>
                    <div style={{ color: '#9aa4b2' }}>A successful signature automatically fills the broadcast bundle below. Reject the approval dialog to test denial.</div>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.signCoinSpends', () => signCoinSpendsForProbe())}>custom spends</button>
                        <button onClick={() => void runProbe('wallet.signCoinSpends', () => signCoinSpendsForProbe(false))}>force full sign</button>
                        <button onClick={() => void runProbe('wallet.signCoinSpends', () => signCoinSpendsForProbe(true))}>force partial sign</button>
                        <button onClick={() => void runProbe('wallet.signCoinSpends', () => sage.wallet.signCoinSpends({ coinSpends: [] }))}>empty spends (expected failure)</button>
                        <button onClick={() => void runProbe('wallet.signCoinSpends', () => sage.wallet.signCoinSpends({ coinSpends: SAMPLE_COIN_SPENDS }))}>invalid sample spend</button>
                    </div>
                </ProbeSection>

                <ProbeSection
                    title='Transaction broadcast'
                    method='wallet.sendTransaction'
                    capability='wallet.send_transaction'
                    granted={granted.has('wallet.send_transaction')}
                    result={results['wallet.sendTransaction']}
                >
                    <label style={fieldStyle()}><span>Spend bundle JSON</span><textarea rows={16} value={spendBundleText} onChange={(event) => setSpendBundleText(event.target.value)} /></label>
                    <div style={{ color: '#ffcf70' }}>A valid bundle is broadcast to the active network. Use testnet or a deliberately invalid bundle unless you intend to submit it.</div>
                    <div style={buttonsStyle()}>
                        <button onClick={() => void runProbe('wallet.sendTransaction', () => sage.wallet.sendTransaction({ spendBundle: parseJson<WalletSendTransactionSpendBundle>('Spend bundle', spendBundleText) }))}>broadcast custom bundle</button>
                        <button onClick={() => void runProbe('wallet.sendTransaction', () => sage.wallet.sendTransaction({ spendBundle: EMPTY_SPEND_BUNDLE }))}>empty spends (expected failure)</button>
                        <button onClick={() => void runProbe('wallet.sendTransaction', () => {
                            const bundle = parseJson<WalletSendTransactionSpendBundle>('Spend bundle', spendBundleText);
                            return sage.wallet.sendTransaction({ spendBundle: { ...bundle, aggregated_signature: '00' } });
                        })}>malformed signature</button>
                    </div>
                </ProbeSection>

                {!hasSageBridge() ? <div style={{ color: '#ff8f8f' }}>Sage bridge is unavailable.</div> : null}
            </div>
        </PageShell>
    );
}
