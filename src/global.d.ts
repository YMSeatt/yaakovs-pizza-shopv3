/// <reference types="vite/client" />

import { BlinkTable } from '@blinkdotnew/sdk';

declare module '@blinkdotnew/sdk' {
  interface BlinkDatabase {
    [key: string]: any;
  }
}
