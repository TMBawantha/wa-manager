import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const db = url && key ? createClient(url, key) : null;
export type Item = {
  id: string;
  kind: string;
  name: string;
  phone: string;
  body: string;
  targets: string[];
  status: string;
  date: number;
  consent: boolean;
};
export const blank: Item = {
  id: "",
  kind: "",
  name: "",
  phone: "",
  body: "",
  targets: [],
  status: "",
  date: 0,
  consent: false,
};
export const localKey = "wa.workspace.2";
