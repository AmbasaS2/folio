export function wireText(text) {
    if (typeof text !== 'string') return text;
    if (typeof text.toWellFormed === 'function') return text.toWellFormed();
    let start = 0, output = '';
    for (let i = 0; i < text.length; i++) {
        const unit = text.charCodeAt(i);
        if (unit < 0xD800 || unit > 0xDFFF) continue;
        if (unit <= 0xDBFF && text.charCodeAt(i + 1) >= 0xDC00 && text.charCodeAt(i + 1) <= 0xDFFF) {
            i++;
            continue;
        }
        output += text.slice(start, i) + '\uFFFD';
        start = i + 1;
    }
    return start ? output + text.slice(start) : text;
}

export function wireJson(value, space) {
    return JSON.stringify(value, (_, item) => wireText(item), space);
}

export function requestFailure(error) {
    const info = {};
    for (let e = error, depth = 0; e && depth < 5; e = e.cause, depth++) {
        const message = String(e.message ?? e).slice(0, 512);
        const status = Number(e.status ?? e.statusCode ?? e.response?.status ?? message.match(/(?:HTTP|status|error)\s*:?\s*([45]\d\d)\b/i)?.[1]);
        if (status >= 400 && status < 600) info.statusCode = status;
        if (/^(?:API request failed: )?Bad Request$/i.test(message)) info.statusCode ??= 400;
        const code = e.code ?? e.error?.code ?? e.response?.data?.error?.code;
        if (code === 'invalid_json') info.isInvalidJson = true;
        if (code === 'context_length_exceeded') info.isContextLimit = true;
        if (typeof e.retryable === 'boolean') info.isRetryable = e.retryable;
        if (e.name === 'AbortError') info.isCancelled = true;
        if (e.name === 'TimeoutError' || /timed? ?out/i.test(message)) info.isTimeout = true;
    }
    return info;
}
