// Canvas renderers need resolved colors and font names instead of var() references.
export function canvasTheme(element: Element) {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue("--" + name).trim();
  return {
    font: style.fontFamily,
    paper: token("paper"),
    surface: token("surface"),
    ink: token("ink"),
    text: token("text"),
    tint: token("tint"),
    rule: token("rule"),
    line: token("line"),
    accent: token("accent"),
    onAccent: token("on-accent"),
    soft: token("soft"),
  };
}
