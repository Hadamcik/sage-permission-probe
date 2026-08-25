import {
    createBridgeRuntimeCore,
    parseJsonOrNull,
    SAGE_BRIDGE_VERSION,
} from 'sage-app-sdk';

type OpenExternalUrlResult = {
    opened: boolean;
};

type BridgeResponse = {
    bridgeVersion?: string;
    id?: string;
    ok?: boolean;
    result?: unknown;
    resultJson?: string | null;
    error?: { message?: string };
};

const core = createBridgeRuntimeCore({
    version: SAGE_BRIDGE_VERSION,
    invokeCommand: 'apps_invoke_bridge',
    requestIdPrefix: 'permission-probe-open-url',
});

const listenerReady = core
    ? core.webview.listen<BridgeResponse>('sage-bridge:response', (event) => {
        const data = event.payload;

        if (
            data.bridgeVersion !== SAGE_BRIDGE_VERSION ||
            typeof data.id !== 'string' ||
            !data.id.startsWith('permission-probe-open-url-')
        ) {
            return;
        }

        const pending = core.pendingRequests.get(data.id);
        if (!pending) return;

        core.pendingRequests.delete(data.id);
        window.clearTimeout(pending.timeoutId);

        if (data.ok) {
            pending.resolve(
                'result' in data ? data.result : parseJsonOrNull(data.resultJson),
            );
        } else {
            pending.reject(new Error(data.error?.message || 'Sage rejected the external URL'));
        }
    }).then(() => undefined)
    : null;

/**
 * Temporary compatibility shim for xch-dev/sage#857.
 * Replace this with sage.environment.openExternalUrl once the updated SDK ships.
 */
export async function openExternalUrl(url: string): Promise<OpenExternalUrlResult> {
    if (!core || !listenerReady) {
        throw new Error('Sage runtime bridge is unavailable');
    }

    await listenerReady;
    return await core.callHost<OpenExternalUrlResult>('environment.openExternalUrl', { url });
}
