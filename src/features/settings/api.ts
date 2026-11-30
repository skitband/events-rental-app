"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";

import type { BusinessSettings, BusinessSettingsInput } from "./types";

export const BRANDING_BUCKET = "branding";
const settingsKey = ["business-settings"] as const;

export function useBusinessSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("business_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return data as BusinessSettings;
    },
  });
}

export function useUpdateBusinessSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: BusinessSettingsInput) => {
      const { data, error } = await createClient()
        .from("business_settings")
        .update(input)
        .eq("id", 1)
        .select("*")
        .single();
      if (error) throw error;
      return data as BusinessSettings;
    },
    onSuccess: (data) => queryClient.setQueryData(settingsKey, data),
  });
}

/** Uploads a new logo, saves its path, and removes the previous file. */
export function useUploadLogo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, previousPath }: { file: File; previousPath: string | null }) => {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `logo-${Date.now()}.${ext}`;

      const upload = await supabase.storage
        .from(BRANDING_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upload.error) throw upload.error;

      const { data, error } = await supabase
        .from("business_settings")
        .update({ logo_path: path })
        .eq("id", 1)
        .select("*")
        .single();
      if (error) throw error;

      if (previousPath) {
        await supabase.storage.from(BRANDING_BUCKET).remove([previousPath]);
      }
      return data as BusinessSettings;
    },
    onSuccess: (data) => queryClient.setQueryData(settingsKey, data),
  });
}

export function getLogoUrl(path: string | null | undefined) {
  if (!path) return null;
  return createClient().storage.from(BRANDING_BUCKET).getPublicUrl(path).data.publicUrl;
}
