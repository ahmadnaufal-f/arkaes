import * as React from "react";
import { createComponent } from "@lit/react";
import { ArkBreadcrumbs as ArkBreadcrumbsElement, defineArkBreadcrumbs } from "@arkaes/ui";

defineArkBreadcrumbs();

export const ArkBreadcrumbs = createComponent({
  react: React,
  tagName: "ark-breadcrumbs",
  elementClass: ArkBreadcrumbsElement,
});
