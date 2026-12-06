// 公開先が .glb を配れないとき用: dist/assets/models/*.glb を {"glb": base64} の .json にする
import { readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
const dir = process.argv[2] ?? 'dist/assets/models';
for (const f of readdirSync(dir).filter((f) => f.endsWith('.glb'))) {
  writeFileSync(`${dir}/${f.replace(/\.glb$/, '.json')}`, JSON.stringify({ glb: readFileSync(`${dir}/${f}`).toString('base64') }));
  unlinkSync(`${dir}/${f}`);
  console.log('packed', f);
}
