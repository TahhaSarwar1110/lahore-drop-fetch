import { supabase } from "@/integrations/supabase/client";

/** Uploads an order reference photo into the signed-in customer's own folder and returns its stored path. */
export async function uploadOrderImage(userId: string, file: File): Promise<string> {
  const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
  // Storage policy requires the first folder to be the uploader's user id
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
  const { error } = await supabase.storage.from("order-images").upload(filePath, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  return filePath;
}
