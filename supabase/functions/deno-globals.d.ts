/** Editor-only types for Supabase Edge Functions (Deno runtime). */

declare namespace Deno {
  namespace env {
    function get(key: string): string | undefined;
  }
}

declare module "https://deno.land/std@0.224.0/http/server.ts" {
  export function serve(
    handler: (request: Request) => Response | Promise<Response>
  ): void;
}

declare module "https://esm.sh/@supabase/supabase-js@2.49.1" {
  // Loose typing for Edge Functions without generated DB types.
  export type ServiceSupabaseClient = import("@supabase/supabase-js").SupabaseClient<
    any,
    "public",
    any,
    any,
    any
  >;

  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: Record<string, unknown>
  ): ServiceSupabaseClient;
}
