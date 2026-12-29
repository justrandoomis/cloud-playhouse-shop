import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Validate caller is an admin
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roles } = await userClient.from("user_roles").select("role").eq("user_id", user.id);
    if (!roles?.some((r) => r.role === "admin")) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for storage operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // List all files in the images bucket
    const { data: files, error: listError } = await supabase.storage
      .from("images")
      .list("products", { limit: 1000 });

    if (listError) throw listError;

    const results = {
      total: files?.length || 0,
      updated: 0,
      errors: [] as string[],
    };

    // Update cache headers for each file by copying it with new metadata
    for (const file of files || []) {
      try {
        const filePath = `products/${file.name}`;
        const { data: fileData, error: downloadError } = await supabase.storage
          .from("images")
          .download(filePath);

        if (downloadError) {
          results.errors.push(`Download error for ${filePath}: ${downloadError.message}`);
          continue;
        }

        const { error: uploadError } = await supabase.storage
          .from("images")
          .update(filePath, fileData, {
            cacheControl: "31536000",
            upsert: true,
          });

        if (uploadError) {
          results.errors.push(`Upload error for ${filePath}: ${uploadError.message}`);
          continue;
        }

        results.updated++;
      } catch (fileError) {
        results.errors.push(`Error processing ${file.name}: ${fileError instanceof Error ? fileError.message : String(fileError)}`);
      }
    }

    // Also update banners folder
    const { data: bannerFiles } = await supabase.storage
      .from("images")
      .list("banners", { limit: 100 });

    for (const file of bannerFiles || []) {
      try {
        const filePath = `banners/${file.name}`;
        const { data: fileData, error: downloadError } = await supabase.storage
          .from("images")
          .download(filePath);

        if (downloadError) continue;

        await supabase.storage
          .from("images")
          .update(filePath, fileData, {
            cacheControl: "31536000",
            upsert: true,
          });

        results.updated++;
      } catch {
        // Skip errors for banners
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Updated cache headers for ${results.updated} of ${results.total} files`,
        details: results,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error updating cache headers:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
