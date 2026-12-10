import { state } from "../core/state.js";

export function missingDust(cost) {
  return Math.max(0, Math.ceil(cost - state.dust));
}