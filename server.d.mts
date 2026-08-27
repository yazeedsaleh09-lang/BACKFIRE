import type { RequestListener } from 'node:http';

export function createStaticHandler(rootDirectory: string): RequestListener;
