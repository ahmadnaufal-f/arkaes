import * as React from "react";
import { createComponent } from "@lit/react";
import {
  ArkTableOfContents as ArkTableOfContentsElement,
  defineArkTableOfContents,
} from "@arkaes/ui";

defineArkTableOfContents();

export const ArkTableOfContents = createComponent({
  react: React,
  tagName: "ark-table-of-contents",
  elementClass: ArkTableOfContentsElement,
});
