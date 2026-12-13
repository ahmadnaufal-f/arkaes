// Custom Elements Manifest config for @arkaes/ui.
//
// The manifest is the single source of truth the bundled MCP server reads to
// answer questions about the component API (see `src/mcp`). Lit's analyzer
// captures properties, attributes, slots, events, CSS custom properties, and
// CSS parts straight from the source and its JSDoc — nothing here is
// hand-authored.
//
// The plugin fills gaps left by the stock analyzer: it resolves declared enum
// and string-union aliases, preserves defaults from fields/constructors,
// marks writable `attribute: false` Lit properties as JS-only inputs, removes
// Lit state, and falls back to CSS selectors only when source types do not
// declare options. This keeps the MCP API precise without treating read-only
// members or internal state as caller inputs.

// Attribute names whose values we are willing to harvest from CSS attribute
// selectors. Kept to genuine "pick one of a set" style hooks so we never
// mistake a state selector (`[disabled]`) or an incidental native selector
// (`input[type="number"]`) for a variant enumeration.
const CSS_OPTION_ATTRS = new Set([
  "variant",
  "size",
  "width",
  "orientation",
  "align",
  "tone",
  "position",
  "label-position",
  "density",
  "placement",
]);

/**
 * @returns {import("@custom-elements-manifest/analyzer").Plugin}
 */
function optionResolutionPlugin() {
  /** enum name -> string member values */
  const enumValues = new Map();
  /** enum name -> member name -> string value */
  const enumMembers = new Map();
  /** alias name -> declared string-literal options */
  const declaredTypeOptions = new Map();
  /** alias name -> source type node, resolved after all declarations are seen */
  const typeAliases = new Map();
  /** class name -> (attribute name -> Set of values seen in CSS selectors) */
  const cssOptions = new Map();
  /** class name -> registered custom element tag name */
  const tagNames = new Map();
  /** class name -> names marked `{ state: true }` in Lit properties */
  const stateProperties = new Map();
  /** class name -> explicitly declared Lit properties with `{ attribute: false }` */
  const propertyOnlyProperties = new Map();
  /** class name -> properties with a writable field or setter declaration */
  const writableProperties = new Map();
  /** class name -> declared instance property types (prefer setter types) */
  const classPropertyTypes = new Map();
  /** class name -> explicit initial values from fields / constructors */
  const classDefaults = new Map();

  const resolveTypeOptions = (node, ts, visiting = new Set()) => {
    if (!node) return null;
    if (ts.isParenthesizedTypeNode(node)) return resolveTypeOptions(node.type, ts, visiting);
    if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal)) {
      return [node.literal.text];
    }
    if (ts.isUnionTypeNode(node)) {
      const options = node.types.flatMap((part) => resolveTypeOptions(part, ts, visiting) ?? []);
      return options.length ? [...new Set(options)] : null;
    }
    if (ts.isTypeReferenceNode(node)) {
      const name = node.typeName.getText();
      if (enumValues.has(name)) return enumValues.get(name);
      if (declaredTypeOptions.has(name)) return declaredTypeOptions.get(name);
      if (visiting.has(name)) return null;
      const alias = typeAliases.get(name);
      if (!alias) return null;
      visiting.add(name);
      const options = resolveTypeOptions(alias, ts, visiting);
      visiting.delete(name);
      if (options?.length) declaredTypeOptions.set(name, options);
      return options;
    }
    if (ts.isTemplateLiteralTypeNode(node)) {
      let options = [node.head.text];
      for (const span of node.templateSpans) {
        const values = resolveTypeOptions(span.type, ts, visiting);
        if (!values?.length) return null;
        options = options.flatMap((prefix) =>
          values.map((value) => `${prefix}${value}${span.literal.text}`),
        );
      }
      return options.length ? [...new Set(options)] : null;
    }
    return null;
  };

  const resolveTypeTextOptions = (typeText) => {
    if (!typeText) return null;
    const options = [];
    for (const part of typeText.split("|")) {
      const trimmed = part.trim();
      const literal = trimmed.match(/^["'](.*)["']$/);
      if (literal) {
        options.push(literal[1]);
      } else if (enumValues.has(trimmed)) {
        options.push(...enumValues.get(trimmed));
      } else if (declaredTypeOptions.has(trimmed)) {
        options.push(...declaredTypeOptions.get(trimmed));
      }
    }
    return options.length ? [...new Set(options)] : null;
  };

  const refreshDeclaredTypeOptions = (ts) => {
    for (const [name, typeNode] of typeAliases) {
      const options = resolveTypeOptions(typeNode, ts);
      if (options?.length) declaredTypeOptions.set(name, options);
    }
  };

  const defaultFromExpression = (expression, ts) => {
    if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
      return expression.text;
    }
    if (ts.isNumericLiteral(expression)) return expression.text;
    if (expression.kind === ts.SyntaxKind.TrueKeyword) return "true";
    if (expression.kind === ts.SyntaxKind.FalseKeyword) return "false";
    if (expression.kind === ts.SyntaxKind.NullKeyword) return "null";
    if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression)) {
      return enumMembers.get(expression.expression.text)?.get(expression.name.text) ?? null;
    }
    return null;
  };

  const hasStateTrue = (property, ts) =>
    ts.isPropertyAssignment(property)
    && ts.isObjectLiteralExpression(property.initializer)
    && property.initializer.properties.some((entry) =>
      ts.isPropertyAssignment(entry)
      && entry.name.getText().replace(/["']/g, "") === "state"
      && entry.initializer.kind === ts.SyntaxKind.TrueKeyword,
    );

  const hasAttributeFalse = (property, ts) =>
    ts.isPropertyAssignment(property)
    && ts.isObjectLiteralExpression(property.initializer)
    && property.initializer.properties.some((entry) =>
      ts.isPropertyAssignment(entry)
      && entry.name.getText().replace(/["']/g, "") === "attribute"
      && entry.initializer.kind === ts.SyntaxKind.FalseKeyword,
    );

  const nameOfProperty = (property) => property.name?.getText().replace(/["']/g, "");

  const hasModifier = (member, ts, modifier) =>
    member.modifiers?.some((item) => item.kind === modifier) ?? false;

  const captureClassMetadata = (decl, ts) => {
    const internal = new Set();
    const propertyOnly = new Set();
    const defaults = new Map();
    const writable = new Set();
    const fieldTypes = new Map();
    const getterTypes = new Map();
    const setterTypes = new Map();
    for (const member of decl.members) {
      if (ts.isPropertyDeclaration(member) && member.name) {
        const name = nameOfProperty(member);
        if (name === "properties" && member.initializer && ts.isObjectLiteralExpression(member.initializer)) {
          for (const property of member.initializer.properties) {
            const propertyName = nameOfProperty(property);
            if (propertyName && hasStateTrue(property, ts)) internal.add(propertyName);
            else if (propertyName && hasAttributeFalse(property, ts)) propertyOnly.add(propertyName);
          }
        }
        if (name === "styles" && member.initializer) collectCssOptions(decl.name.getText(), member.initializer.getText());
        if (name && member.initializer) {
          const value = defaultFromExpression(member.initializer, ts);
          if (value !== null) defaults.set(name, value);
        }
        if (name && name !== "properties" && !hasModifier(member, ts, ts.SyntaxKind.StaticKeyword)) {
          if (member.type) fieldTypes.set(name, member.type.getText());
          const isInternal = name.startsWith("#")
            || hasModifier(member, ts, ts.SyntaxKind.PrivateKeyword)
            || hasModifier(member, ts, ts.SyntaxKind.ProtectedKeyword);
          if (!isInternal && !hasModifier(member, ts, ts.SyntaxKind.ReadonlyKeyword)) writable.add(name);
        }
      }

      if ((ts.isGetAccessorDeclaration(member) || ts.isSetAccessorDeclaration(member)) && member.name) {
        const name = nameOfProperty(member);
        if (name && !hasModifier(member, ts, ts.SyntaxKind.StaticKeyword)) {
          const isInternal = name.startsWith("#")
            || hasModifier(member, ts, ts.SyntaxKind.PrivateKeyword)
            || hasModifier(member, ts, ts.SyntaxKind.ProtectedKeyword);
          if (ts.isSetAccessorDeclaration(member)) {
            if (!isInternal) writable.add(name);
            const valueType = member.parameters[0]?.type;
            if (valueType) setterTypes.set(name, valueType.getText());
          } else if (member.type) {
            getterTypes.set(name, member.type.getText());
          }
        }
      }

      // Constructor assignments are the source of defaults for accessor-backed
      // Lit properties such as ark-button's tone, size, and variant.
      if (ts.isConstructorDeclaration(member) && member.body) {
        for (const statement of member.body.statements) {
          if (!ts.isExpressionStatement(statement) || !ts.isBinaryExpression(statement.expression)) continue;
          const { left, operatorToken, right } = statement.expression;
          if (
            operatorToken.kind === ts.SyntaxKind.EqualsToken
            && ts.isPropertyAccessExpression(left)
            && left.expression.kind === ts.SyntaxKind.ThisKeyword
          ) {
            const value = defaultFromExpression(right, ts);
            if (value !== null) defaults.set(left.name.text, value);
          }
        }
      }
    }
    if (internal.size) stateProperties.set(decl.name.getText(), internal);
    if (propertyOnly.size) propertyOnlyProperties.set(decl.name.getText(), propertyOnly);
    if (defaults.size) classDefaults.set(decl.name.getText(), defaults);
    if (writable.size) writableProperties.set(decl.name.getText(), writable);
    const types = new Map([...getterTypes, ...fieldTypes, ...setterTypes]);
    if (types.size) classPropertyTypes.set(decl.name.getText(), types);
  };

  const collectCssOptions = (className, cssText) => {
    const seen = cssOptions.get(className) ?? new Map();
    const re = /\[([a-z][a-z0-9-]*)=["']([^"']+)["']\]/gi;
    let match;
    while ((match = re.exec(cssText)) !== null) {
      const attr = match[1].toLowerCase();
      if (!CSS_OPTION_ATTRS.has(attr)) continue;
      const set = seen.get(attr) ?? new Set();
      set.add(match[2]);
      seen.set(attr, set);
    }
    if (seen.size) cssOptions.set(className, seen);
  };

  return {
    name: "arkaes-option-resolution",

    analyzePhase({ ts, node }) {
      // Elements register through the `defineElement("tag", Class)` guard rather
      // than `customElements.define`, so the stock analyzer never links a tag
      // name. Recover the mapping from those calls.
      if (
        ts.isCallExpression(node) &&
        node.expression.getText() === "defineElement" &&
        node.arguments.length >= 2 &&
        ts.isStringLiteral(node.arguments[0]) &&
        ts.isIdentifier(node.arguments[1])
      ) {
        tagNames.set(node.arguments[1].getText(), node.arguments[0].text);
      }

      // Harvest string enums so enum-typed attributes can be expanded.
      if (ts.isEnumDeclaration(node)) {
        const values = [];
        const members = new Map();
        for (const member of node.members) {
          if (member.initializer && ts.isStringLiteral(member.initializer)) {
            values.push(member.initializer.text);
            members.set(member.name.getText().replace(/["']/g, ""), member.initializer.text);
          }
        }
        if (values.length) {
          enumValues.set(node.name.getText(), values);
          enumMembers.set(node.name.getText(), members);
        }
      }

      // Resolve named string unions and template literal aliases, for example
      // `type ButtonToneValue = `${ButtonTone}``. This keeps declared API
      // choices ahead of the less precise CSS selector fallback.
      if (ts.isTypeAliasDeclaration(node)) {
        typeAliases.set(node.name.getText(), node.type);
      }

      // Harvest `static styles = css`...`` so CSS-only variants are recoverable.
      if (ts.isClassDeclaration(node) && node.name) {
        captureClassMetadata(node, ts);
      }

      // Resolve aliases as more enums / aliases become available. This runs
      // during analyzePhase because packageLinkPhase doesn't receive TypeScript.
      refreshDeclaredTypeOptions(ts);
    },

    packageLinkPhase({ customElementsManifest }) {
      for (const mod of customElementsManifest.modules) {
        for (const decl of mod.declarations ?? []) {
          // Link the recovered tag name onto the declaration and expose the
          // standard custom-element-definition export.
          if (decl.customElement && !decl.tagName && tagNames.has(decl.name)) {
            decl.tagName = tagNames.get(decl.name);
            mod.exports = mod.exports ?? [];
            const hasDefinition = mod.exports.some(
              (exp) => exp.kind === "custom-element-definition" && exp.name === decl.tagName,
            );
            if (!hasDefinition) {
              mod.exports.push({
                kind: "custom-element-definition",
                name: decl.tagName,
                declaration: { name: decl.name, module: mod.path },
              });
            }
          }

          const perClassCss = cssOptions.get(decl.name);
          const states = stateProperties.get(decl.name) ?? new Set();
          const propertyOnly = propertyOnlyProperties.get(decl.name) ?? new Set();
          const writable = writableProperties.get(decl.name) ?? new Set();
          const propertyTypes = classPropertyTypes.get(decl.name) ?? new Map();
          const defaults = classDefaults.get(decl.name) ?? new Map();

          // Lit state is implementation detail, not public element API.
          if (states.size) {
            decl.attributes = (decl.attributes ?? []).filter(
              (attr) => !states.has(attr.fieldName ?? attr.name),
            );
            decl.members = (decl.members ?? []).filter((member) => !states.has(member.name));
          }

          // Preserve the distinction between public JS-only Lit inputs and
          // regular class members that are not part of the reactive API.
          if (propertyOnly.size) {
            decl.attributes = (decl.attributes ?? []).filter(
              (attr) => !propertyOnly.has(attr.fieldName ?? attr.name),
            );
            for (const member of decl.members ?? []) {
              if (!propertyOnly.has(member.name)) continue;
              member.attribute = false;
              member.mcpInput = writable.has(member.name);
            }
            for (const name of propertyOnly) {
              if ((decl.members ?? []).some((member) => member.name === name)) continue;
              const type = propertyTypes.get(name);
              decl.members = decl.members ?? [];
              decl.members.push({
                kind: "field",
                name,
                attribute: false,
                mcpInput: writable.has(name),
                ...(type ? { type: { text: type } } : {}),
              });
            }
          }

          const resolve = (attrName, typeObj) => {
            if (typeObj?.text) {
              const options = resolveTypeTextOptions(typeObj.text);
              if (options?.length) {
                typeObj.text = options.map((value) => JSON.stringify(value)).join(" | ");
                return;
              }
            }
            // No enum expansion happened — try CSS-derived options.
            const values = perClassCss?.get(String(attrName).toLowerCase());
            if (values && values.size) {
              const union = [...values].map((value) => JSON.stringify(value)).join(" | ");
              if (typeObj) typeObj.text = union;
            }
          };

          for (const attr of decl.attributes ?? []) {
            if (!attr.type) attr.type = { text: "string" };
            const name = attr.fieldName ?? attr.name;
            const declaredType = propertyTypes.get(name);
            if (declaredType) attr.type.text = declaredType;
            resolve(attr.name, attr.type);
            if (defaults.has(name)) attr.default = JSON.stringify(defaults.get(name));
          }
          for (const member of decl.members ?? []) {
            if (member.type) {
              const declaredType = propertyTypes.get(member.name);
              if (declaredType) member.type.text = declaredType;
              resolve(typeof member.attribute === "string" ? member.attribute : member.name, member.type);
            }
            if (defaults.has(member.name)) member.default = JSON.stringify(defaults.get(member.name));
          }
        }
      }
    },
  };
}

export default {
  globs: ["src/primitives/**/*.ts", "src/components/**/*.ts", "src/patterns/**/*.ts"],
  exclude: ["**/*.test.ts", "**/__tests__/**", "**/index.ts"],
  litelement: true,
  outdir: ".",
  plugins: [optionResolutionPlugin()],
};
