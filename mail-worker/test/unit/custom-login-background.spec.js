import {afterEach, describe, expect, it, vi} from 'vitest';
import app from '../../src/hono/webs';
import settingService from '../../src/service/setting-service';
import r2Service from '../../src/service/r2-service';

const key = 'static/background/abc.png';
const get = path => app.request('https://mail.example' + path, {}, {});
afterEach(() => vi.restoreAllMocks());

describe('custom login background', () => {
  it('serves the configured image, never a supplied attachment key', async () => {
    vi.spyOn(settingService, 'query').mockResolvedValue({background:key,loginTemplate:'custom'});
    const read = vi.spyOn(r2Service,'toObjResp').mockResolvedValue(new Response(new Uint8Array([137,80,78,71]), {headers:{'Content-Type':'image/png'}}));
    const response = await get('/setting/loginBackground?key=attachments/private.png');
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(read.mock.calls[0][1]).toBe(key);
  });
  it.each([{background:'attachments/private.png',loginTemplate:'custom'}, {background:key,loginTemplate:'minimal'}])('rejects nonpublic backgrounds: %s', async setting => {
    vi.spyOn(settingService,'query').mockResolvedValue(setting);
    const read = vi.spyOn(r2Service,'toObjResp');
    expect((await get('/setting/loginBackground')).status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });
  it('rejects an object served as non-image', async () => {
    vi.spyOn(settingService,'query').mockResolvedValue({background:key,loginTemplate:'custom'});
    vi.spyOn(r2Service,'toObjResp').mockResolvedValue(new Response('bad', {headers:{'Content-Type':'application/octet-stream'}}));
    expect((await get('/setting/loginBackground')).status).toBe(404);
  });
  it('rejects malformed or unsupported upload input before storage access', async () => {
    const query = vi.spyOn(settingService,'query');
    await expect(settingService.setBackground({}, {background:'data:image/svg+xml;base64,AAAA'})).rejects.toMatchObject({code:400});
    await expect(settingService.setBackground({}, {background:'data:image/png;base64,A'})).rejects.toMatchObject({code:400});
    expect(query).not.toHaveBeenCalled();
  });
});
