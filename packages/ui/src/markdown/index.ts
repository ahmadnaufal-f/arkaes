export { renderMarkdown, renderMarkdownAsync } from "./render";
export { markdownStyles } from "./styles";
export {
  MarkdownFeature,
  MarkdownHeadingStyle,
  MarkdownRemoteImagePolicy,
  MarkdownTrust,
  normalizeMarkdownFeatures,
  normalizeMarkdownHeadingStyle,
  normalizeMarkdownRemoteImagePolicy,
  normalizeMarkdownTrust,
  resolveMarkdownOptions,
} from "./options";

export type {
  MarkdownAsyncHighlighter,
  MarkdownAsyncOptions,
  MarkdownFeatureValue,
  MarkdownHeadingStyleValue,
  MarkdownHighlighter,
  MarkdownOptions,
  MarkdownRemoteImagePolicyValue,
  MarkdownTrustValue,
  ResolvedMarkdownOptions,
} from "./options";
