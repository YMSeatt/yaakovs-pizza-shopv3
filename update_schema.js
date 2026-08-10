import { createClient } from '@blinkdotnew/sdk';
import { readFileSync } from 'fs';
const env = readFileSync('.env.local', 'utf-8');
const projectId = env.match(/VITE_BLINK_PROJECT_ID=(.*)/)[1];
const secretKey = env.match(/BLINK_SECRET_KEY=(.*)/)[1];
const blink = createClient({ projectId, secretKey });
async function run() {
  try {
    await blink.db.sql(`ALTER TABLE orders ADD COLUMN delivery_address TEXT;`);
    console.log("Column added");
  } catch (e) {
    if (e.message.includes('duplicate column')) console.log('Column already exists');
    else console.error(e);
  }
}
run();
