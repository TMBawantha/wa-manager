export type Item = {
  repeat?: string;
  when?: string;
  runs?: Record<
    string,
    { done?: string[]; skipped?: string[]; current?: string }
  >;
  done?: string[];
  skipped?: string[];
  current?: string;
  birthday?: string;
  wished?: string;
  tags?: string;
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
