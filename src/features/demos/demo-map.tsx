import type { ComponentType } from "react";

import { DentalDemo } from "./dental";
import { SaasDemo } from "./saas";

export const demoComponents: Record<string, ComponentType> = {
  "phong-kham-nha-khoa": DentalDemo,
  "ra-mat-ung-dung": SaasDemo,
};
