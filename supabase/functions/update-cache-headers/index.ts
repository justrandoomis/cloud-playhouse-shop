import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // List all files in the images bucket
    const { data: files, error: listError } = await supabase.storage
      .from("images")
      .list("products", { limit: 1000 });

    if (listError) {
      throw listError;
    }

    const results = {
      total: files?.length || 0,
      updated: 0,
      errors: [] as string[],
    };

    // Update cache headers for each file by copying it with new metadata
    for (const file of files || []) {
      try {
        const filePath = `products/${file.name}`;
        
        // Download the file
        const { data: fileData, error: downloadError } = await supabase.storage
          .from("images")
          .download(filePath);

        if (downloadError) {
          results.errors.push(`Download error for ${filePath}: ${downloadError.message}`);
          continue;
        }

        // Re-upload with cache headers
        const { error: uploadError } = await supabase.storage
          .from("images")
          .update(filePath, fileData, {
            cacheControl: "31536000", // 1 year
            upsert: true,
          });

        if (uploadError) {
          results.errors.push(`Upload error for ${filePath}: ${uploadError.message}`);
          continue;
        }

        results.updated++;
      } catch (fileError: any) {
        results.errors.push(`Error processing ${file.name}: ${fileError.message}`);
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
  } catch (error: any) {
    console.error("Error updating cache headers:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
