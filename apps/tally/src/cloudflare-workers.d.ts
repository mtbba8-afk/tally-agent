declare module "cloudflare:workers" {
  type DemoStatement = {
    bind(...values: unknown[]): DemoStatement;
    first<T>(): Promise<T | null>;
    run(): Promise<unknown>;
  };

  export const env: {
    DB?: {
      prepare(sql: string): DemoStatement;
    };
  };
}
