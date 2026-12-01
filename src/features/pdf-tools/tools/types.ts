export type Preset = Record<string, string | number | boolean>;
export interface ToolProps {
  preset: Preset;
  slug: string;
}
