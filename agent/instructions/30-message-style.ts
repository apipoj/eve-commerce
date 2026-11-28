import { defineInstructions } from "eve/instructions";
import content from "./content/message-style.md?raw";
import { instructionsVariant, optionalInstructions } from "./lib/variant";

export default defineInstructions({
  content: optionalInstructions(
    content,
    instructionsVariant(process.env.EVE_INSTRUCTIONS_VARIANT, process.env.NODE_ENV, process.env.EVE_ABLATION),
  ),
});
