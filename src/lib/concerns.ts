import { CONCERN_TAGS } from "./constants";
import type { Concern, EffectTag } from "./types";

/** 고민들과 관련된 효과 태그 집합 (주·보조 모두) */
export function concernTagSet(concerns: Concern[]): Set<EffectTag> {
  return new Set(concerns.flatMap((c) => (CONCERN_TAGS[c] ?? []).map((x) => x.tag)));
}
