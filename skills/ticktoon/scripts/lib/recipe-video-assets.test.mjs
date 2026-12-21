import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { installVideos } from '../../platform/project/video-assets.mjs';

test('video recipe paths survive deleting out/media and regenerating', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ticktoon-video-assets-'));
  try {
    mkdirSync(path.join(dir, 'out', 'media'), { recursive: true });
    writeFileSync(path.join(dir, 'out', 'media', 'pexels-1.mp4'), 'fake video');

    const doc = { scenes: [{ params: { src: 'out/media/pexels-1.mp4', start: 0 } }] };
    const planned = { scenes: [{ params: { ...doc.scenes[0].params } }] };
    const videos = installVideos({ dir, planned, doc });

    assert.equal(videos[0].relative, 'assets/video/footage-01.mp4');
    assert.equal(doc.scenes[0].params.src, 'assets/video/footage-01.mp4');
    assert.equal(planned.scenes[0].params.src, 'footage-01');
    assert.ok(existsSync(path.join(dir, 'assets', 'video', 'footage-01.mp4')));

    rmSync(path.join(dir, 'out'), { recursive: true, force: true });

    const secondPlanned = { scenes: [{ params: { src: doc.scenes[0].params.src, start: 0 } }] };
    assert.doesNotThrow(() => installVideos({ dir, planned: secondPlanned, doc }));
    assert.equal(doc.scenes[0].params.src, 'assets/video/footage-01.mp4');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
