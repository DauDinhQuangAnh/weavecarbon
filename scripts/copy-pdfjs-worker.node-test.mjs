import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { copyPdfjsWorker } from './copy-pdfjs-worker.mjs';

test('chép worker pdf.js vào public/vendor/pdfjs để không phải tải từ CDN', () => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfjs-worker-'));
  const written = copyPdfjsWorker({ targetDir: target });
  assert.deepEqual(written, [path.join(target, 'pdf.worker.min.mjs')]);
  assert.ok(fs.statSync(written[0]).size > 100_000);
});
