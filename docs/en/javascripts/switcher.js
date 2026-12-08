// Package and version dropdowns in the header, read from docs.json at the site root.
// URLs follow /diwan/{lang}{package}/{version}/{page}; the home page has no package or version.
(function () {
  const script = document.currentScript;
  const base = new URL("..", script.src);
  const isArabic = (path) => path.startsWith("ar/");

  function locate(manifest) {
    const path = decodeURI(location.pathname).slice(decodeURI(base.pathname).length);
    const lang = isArabic(path) ? "ar/" : "";
    const parts = path.slice(lang.length).split("/");
    const pkg = manifest.packages.find((p) => p.key === parts[0]);
    if (!pkg) return { lang, pkg: null, version: null, page: "" };
    return { lang, pkg, version: parts[1] || pkg.defaultVersion, page: parts.slice(2).join("/") };
  }

  function select(label, options, onChange) {
    const element = document.createElement("select");
    element.className = "diwan-switcher__select";
    element.setAttribute("aria-label", label);
    options.forEach(([value, text, isSelected]) => element.add(new Option(text, value, isSelected, isSelected)));
    element.addEventListener("change", () => onChange(element.value));
    return element;
  }

  async function go(url) {
    const response = await fetch(url, { method: "HEAD" }).catch(() => null);
    if (response && response.ok) {
      location.href = url;
    } else {
      alert("This version is not in this build. It is served by the published site.");
    }
  }

  function render(manifest) {
    const here = locate(manifest);
    const box = document.createElement("div");
    box.className = "diwan-switcher";
    const packages = [["", manifest.name, !here.pkg]].concat(
      manifest.packages.map((p) => [p.key, p.title, here.pkg === p])
    );
    box.append(select("Package", packages, (key) => {
      const target = manifest.packages.find((p) => p.key === key);
      location.href = new URL(here.lang + (target ? `${target.key}/${target.defaultVersion}/` : ""), base);
    }));
    if (here.pkg) {
      const versions = here.pkg.versions.map((v) => [v.name, v.title, v.name === here.version]);
      box.append(select("Version", versions, (name) => {
        go(new URL(`${here.lang}${here.pkg.key}/${name}/${here.page}`, base));
      }));
    }
    const anchor = document.querySelector(".md-header__inner .md-header__title");
    if (anchor) anchor.after(box);
  }

  fetch(new URL("docs.json", base))
    .then((response) => response.json())
    .then(render)
    .catch(() => {});
})();
