// Minimal surface used by the existing jsdom dependency; intentionally excludes script execution.
declare module "jsdom" {
  export class JSDOM {
    constructor(text: string, options?: { contentType: string });
    window: { document: Document; close(): void };
  }
}
