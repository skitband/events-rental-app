export type BusinessSettings = {
  id: number;
  business_name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_path: string | null;
  quotation_terms: string | null;
  invoice_notes: string | null;
  updated_at: string;
};

export type BusinessSettingsInput = Partial<
  Omit<BusinessSettings, "id" | "updated_at">
>;
