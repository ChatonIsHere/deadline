import { BadRequestException } from '@nestjs/common';
import { lookup as dnsLookup } from 'node:dns';
import { get as httpsGet } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { MAX_UPLOAD } from '../shared/images';

// Copying a picture from a link. The server does the fetching, so a link mustn't reach anything
// on its own network: only https, only public addresses (checked on the address it connects to,
// after every redirect), with limits on size and time.

const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

const blocked = new BlockList();
for (const [net, bits] of [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.0.2.0', 24],
    ['192.88.99.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['198.51.100.0', 24],
    ['203.0.113.0', 24],
    ['224.0.0.0', 4],
    ['240.0.0.0', 4],
] as const)
    blocked.addSubnet(net, bits, 'ipv4');
// Only global unicast is public, less the ranges in it that stand for other networks (Teredo, documentation, 6to4)
const global6 = new BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
blocked.addSubnet('2001::', 23, 'ipv6');
blocked.addSubnet('2001:db8::', 32, 'ipv6');
blocked.addSubnet('2002::', 16, 'ipv6');

/** Whether an address is out on the internet, not on this machine or a private network. */
export function isPublicAddress(address: string): boolean {
    const family = isIP(address);
    if (family === 4) return !blocked.check(address, 'ipv4');
    if (family === 6) return global6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
    return false;
}

const refused = () => new BadRequestException("The board can't fetch from that address.");

/** Looks a name up and refuses it if any of its addresses is private. What's checked here is what's connected to. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
    dnsLookup(hostname, { ...options, all: true }, (err, found) => {
        if (err) return callback(err, '', 0);
        if (!found.length || found.some((a) => !isPublicAddress(a.address))) return callback(refused(), '', 0);
        if (options.all) return (callback as unknown as (e: null, a: typeof found) => void)(null, found);
        callback(null, found[0].address, found[0].family);
    });
};

/** The address in a link, if the board would fetch from it: https on its usual port, no sign-in, not a private IP. */
export function checkImageLink(link: string): URL {
    let url: URL;
    try {
        url = new URL(link);
    } catch {
        throw new BadRequestException("That isn't a link.");
    }
    if (url.protocol !== 'https:') throw new BadRequestException('The link has to start with https://');
    if (url.port || url.username || url.password) throw refused();
    // An IP in the link is connected to without a lookup, so it's checked here
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (isIP(host) && !isPublicAddress(host)) throw refused();
    return url;
}

type Answer = { redirect: string } | { data: Buffer };

function request(url: URL, signal: AbortSignal): Promise<Answer> {
    return new Promise((resolve, reject) => {
        const req = httpsGet(url, { lookup: publicLookup, signal, agent: false, headers: { Accept: 'image/*', 'User-Agent': 'Mozilla/5.0 (compatible; image fetch)' } }, (res) => {
            const status = res.statusCode ?? 0;
            const fail = (message: string) => {
                res.destroy();
                reject(new BadRequestException(message));
            };
            if (status >= 300 && status < 400 && res.headers.location) {
                res.destroy();
                return resolve({ redirect: res.headers.location });
            }
            if (status !== 200) return fail(`That site answered ${status} instead of a picture.`);
            if (!res.headers['content-type']?.toLowerCase().startsWith('image/')) return fail("That link isn't a picture. Use the picture's own address (right click it, copy image address).");
            const tooBig = `That picture's over ${MAX_UPLOAD / 1024 / 1024} MB.`;
            if (Number(res.headers['content-length'] ?? 0) > MAX_UPLOAD) return fail(tooBig);
            const parts: Buffer[] = [];
            let size = 0;
            res.on('data', (part: Buffer) => {
                size += part.length;
                if (size > MAX_UPLOAD) return fail(tooBig);
                parts.push(part);
            });
            res.on('end', () => resolve({ data: Buffer.concat(parts) }));
            res.on('error', reject);
        });
        req.on('error', reject);
    });
}

/** The picture at a link. Throws a BadRequestException saying what's wrong when there isn't one to have. */
export async function fetchImage(link: string): Promise<Buffer> {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    let url = checkImageLink(link);
    try {
        for (let i = 0; i <= MAX_REDIRECTS; i++) {
            const answer = await request(url, signal);
            if ('data' in answer) return answer.data;
            url = checkImageLink(new URL(answer.redirect, url).href);
        }
    } catch (err) {
        if (err instanceof BadRequestException) throw err;
        throw new BadRequestException("The board couldn't get a picture from that link.");
    }
    throw new BadRequestException('That link goes round in circles.');
}
