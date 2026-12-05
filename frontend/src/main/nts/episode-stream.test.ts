import { describe, expect, it } from 'vitest'
import { pickFormat, resolveEpisodeStream } from './episode-stream'

describe('pickFormat', () => {
  it('takes the highest-bitrate HLS audio when that is all a host offers', () => {
    expect(
      pickFormat([
        { url: 'https://x/96.m3u8', protocol: 'm3u8_native', acodec: 'mp4a', abr: 96 },
        { url: 'https://x/160.m3u8', protocol: 'm3u8_native', acodec: 'mp4a', abr: 160 }
      ])
    ).toEqual({ url: 'https://x/160.m3u8', kind: 'hls' })
  })

  it('prefers a progressive file over HLS', () => {
    expect(
      pickFormat([
        { url: 'https://x/320.m3u8', protocol: 'm3u8_native', acodec: 'mp4a', abr: 320 },
        { url: 'https://x/128.mp3', protocol: 'https', acodec: 'mp3', abr: 128 }
      ])
    ).toEqual({ url: 'https://x/128.mp3', kind: 'progressive' })
  })

  it('ignores video and silent formats', () => {
    expect(
      pickFormat([
        { url: 'https://x/v.mp4', protocol: 'https', acodec: 'aac', vcodec: 'avc1' },
        { url: 'https://x/n.mp4', protocol: 'https', acodec: 'none' }
      ])
    ).toBeNull()
  })
})

describe('resolveEpisodeStream', () => {
  it.each([
    'https://evil.example.com/track',
    'http://soundcloud.com/insecure',
    'https://soundcloud.com.evil.com/x',
    '--exec=rm -rf /',
    'file:///etc/passwd'
  ])('refuses %s before running yt-dlp', async (url) => {
    await expect(resolveEpisodeStream(url)).rejects.toThrow()
  })
})
