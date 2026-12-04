import { gateway, wrapLanguageModel, type LanguageModel } from "ai";

export function ownerModel(model: LanguageModel) {
  return wrapLanguageModel({
    model: typeof model === "string" ? gateway(model) : model,
    middleware: {
      transformParams: async ({ params }) => ({
        ...params,
        tools: params.tools?.filter((tool) => tool.name !== "web_search"),
      }),
    },
  });
}
