import { createClient } from '@blinkdotnew/sdk';
import { readFileSync, existsSync } from 'fs';

async function run() {
  const envFile = '.env.local';
  if (!existsSync(envFile)) {
    console.log(".env.local not found, skipping day notes migration.");
    return;
  }
  try {
    const env = readFileSync(envFile, 'utf-8');
    const projectIdMatch = env.match(/VITE_BLINK_PROJECT_ID=(.*)/);
    const secretKeyMatch = env.match(/BLINK_SECRET_KEY=(.*)/);
    if (!projectIdMatch || !secretKeyMatch) {
      console.log("Credentials not found in .env.local, skipping day notes migration.");
      return;
    }
    const projectId = projectIdMatch[1];
    const secretKey = secretKeyMatch[1];
    const blink = createClient({ projectId, secretKey });

    await blink.db.sql(`ALTER TABLE available_dates ADD COLUMN notes TEXT;`);
    console.log("Column 'notes' added successfully to available_dates.");
  } catch (e) {
    if (e && typeof e === 'object' && 'message' in e && typeof e.message === 'string' && (e.message.includes('duplicate column') || e.message.includes('already exists'))) {
      console.log('Column already exists on available_dates.');
    } else {
      console.error(e);
    }
  }
}
run();
