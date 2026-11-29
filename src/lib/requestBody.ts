/** Read a bounded UTF-8 body without first buffering an unlimited request. */
export async function readBoundedBody(request: Request, maxBytes: number): Promise<string> {
    const reader = request.body?.getReader();
    if (!reader)
        return "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let total = 0;
    let text = "";
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done)
                break;
            total += value.byteLength;
            if (total > maxBytes) {
                await reader.cancel();
                throw new RangeError("Payload too large");
            }
            text += decoder.decode(value, { stream: true });
        }
        return text + decoder.decode();
    }
    finally {
        reader.releaseLock();
    }
}
