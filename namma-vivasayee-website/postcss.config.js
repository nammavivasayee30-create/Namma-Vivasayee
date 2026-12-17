import prefixSelector from "postcss-prefix-selector";

// The app's own screens (src/app-shared) bring the app's stylesheets. They are scoped to
// the .nv-app wrapper so they never change the website's Tailwind pages.
const scopeAppStyles = prefixSelector({
  prefix: ".nv-app",
  includeFiles: [/[\\/]src[\\/]app-shared[\\/]/],
  transform(prefix, selector, prefixed) {
    if (/^(:root|html|body)$/.test(selector)) return prefix;
    if (/^html\s*,\s*body$/.test(selector)) return prefix;
    if (/^(html|body)[\s:.[>]/.test(selector)) return selector.replace(/^(html\s+body|html|body)/, prefix);
    if (selector === "*") return `${prefix}, ${prefix} *`;
    return prefixed;
  },
});

export default {
  plugins: [
    scopeAppStyles,
    (await import("tailwindcss")).default,
    (await import("autoprefixer")).default,
  ],
};
