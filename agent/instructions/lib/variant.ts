export type InstructionsVariant = "full" | "no-shopping-guide" | "minimal";

/** Deliberately takes values, rather than reading process.env, for offline tests. */
export function instructionsVariant(value?: string, nodeEnv?: string, ablation?: string): InstructionsVariant {
  if (nodeEnv === "production" || ablation !== "1") return "full";
  return value === "minimal" || value === "no-shopping-guide" ? value : "full";
}

/** Split only level-one sections; nested headings remain part of their section. */
export function roleForVariant(content: string, variant: InstructionsVariant): string {
  if (variant === "full") return content;
  const keep = new Set(["Identity", "Language", "Trust boundary"]);
  return content.split(/(?=^# [^\n]+$)/mu).filter((section) => {
    const title = /^# ([^\n]+)$/mu.exec(section)?.[1]?.trim();
    return variant === "minimal" ? title !== undefined && keep.has(title) : title !== "Shopping and checkout";
  }).join("").trimEnd();
}

export function optionalInstructions(content: string, variant: InstructionsVariant): string {
  return variant === "minimal" ? "" : content;
}
