import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkImageLink, fetchImage, isPublicAddress } from './remote-image';

describe('pictures from a link', () => {
    it('knows public addresses from private ones', () => {
        for (const ip of ['1.1.1.1', '93.184.216.34', '2606:4700:4700::1111']) assert.ok(isPublicAddress(ip), ip);
        for (const ip of ['127.0.0.1', '10.0.0.5', '172.20.1.1', '192.168.1.1', '169.254.169.254', '100.91.161.53', '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '64:ff9b::7f00:1', '2002:7f00:1::', 'localhost'])
            assert.ok(!isPublicAddress(ip), ip);
    });

    it('takes only plain https links to somewhere public', () => {
        assert.equal(checkImageLink('https://example.com/a.png').hostname, 'example.com');
        for (const link of ['http://example.com/a.png', 'file:///etc/passwd', 'nonsense', 'https://127.0.0.1/a.png', 'https://2130706433/a.png', 'https://0x7f.1/a.png', 'https://[::1]/a.png', 'https://[::ffff:127.0.0.1]/a.png', 'https://user:pw@example.com/a.png', 'https://example.com:8443/a.png'])
            assert.throws(() => checkImageLink(link), Error, link);
    });

    it('refuses a name that points at this machine', async () => {
        await assert.rejects(fetchImage('https://localhost/a.png'), /can't fetch from that address/);
    });
});
