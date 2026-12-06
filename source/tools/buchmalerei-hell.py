"""Erzeugt src/styles/buchmalerei.gen.css: hält die dunklen Festfarben aus app.css im hellen Gewand „Buchmalerei“ lesbar.
Aufruf: python3 tools/buchmalerei-hell.py (nach Änderungen an app.css erneut ausführen)."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
css = (root / "src/styles/app.css").read_text(encoding="utf-8")
css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
# @-Blöcke (keyframes, media) entfernen
out_css, i = [], 0
while i < len(css):
    if css[i] == "@":
        j = css.index("{", i); depth = 1; k = j + 1
        while depth:
            depth += {"{": 1, "}": -1}.get(css[k], 0); k += 1
        i = k; continue
    out_css.append(css[i]); i += 1
css = "".join(out_css)
SKIP = re.compile(r"^\.(jz|fw-desc|fb-pergament|fb-luecke|fb-zeile|daycard|dc-|avatar|gf-chip|gf-blob|ew-|btn\.ew|wp-|am-|tg i|tile-frame \.tf|arms|backdrop|bd|refl|rip|sheet-bg)")
SILVER = re.compile(r"linear-gradient\(170deg, #f6f7f9, #9aa1a8 45%, #e2e5e8 55%, #8a9097\)")
RED = re.compile(r"linear-gradient\(180deg, #(?:b3243b|c9354a), #6a0f20\)")
def white(m, f): return f"rgba(34,48,43,{max(.05, round(float(m.group(1)) * f, 3))})"
out = []
for skin, hell in (("buchmalerei", True), ("buchmalerei-nacht", False)):
  rules = []
  for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
      sel = " ".join(sel.split())
      if not sel or SKIP.match(sel): continue
      silver = bool(SILVER.search(body))
      decls = []
      for d in body.split(";"):
          if ":" not in d: continue
          p, v = [x.strip() for x in d.split(":", 1)]
          o = v
          if p in ("background", "background-color", "border", "border-top", "border-bottom", "border-color", "box-shadow", "filter", "stroke", "outline"):
              o = SILVER.sub("var(--btn-bg)", o)
              o = RED.sub("var(--burgund)", o)
              if hell: o = re.sub(r"rgba\(255,\s*255,\s*255,\s*([\d.]+)\)", lambda m: white(m, 1.0 if p.startswith("border") or p == "stroke" else .9), o)
              o = re.sub(r"rgba\(179,\s*36,\s*59,\s*([\d.]+)\)", r"rgba(154,82,51,\1)", o)
              if hell: o = re.sub(r"rgba\(0,\s*0,\s*0,\s*([\d.]+)\)", lambda m: f"rgba(34,48,43,{round(float(m.group(1)) * (.3 if p in ('box-shadow','filter') else .5), 3)})", o)
              if hell: o = o.replace("#2a2a2e", "var(--surface)").replace("#2c2c30", "var(--surface)").replace("#b3243b", "var(--burgund)")
          elif p == "color":
              if silver and v in ("#111", "#111214"): o = "var(--btn-ink)"
              elif hell and v in ("#e9edf0", "#dde1e5", "#f3f7f4"): o = "var(--text)"
              elif hell and v.startswith("rgba(214,219,224"): o = "rgba(34,48,43,.55)"
              elif hell and v.startswith("rgba(255,255,255"): o = "var(--text-dim)"
          if o != v: decls.append(f"{p}: {o}")
      if decls:
          scoped = ", ".join(f'[data-skin="{skin}"] {s.strip()}' for s in sel.split(","))
          rules.append(f"{scoped} {{ {'; '.join(decls)}; }}")
  out += rules
(root / "src/styles/buchmalerei.gen.css").write_text("/* Erzeugt von tools/buchmalerei-hell.py, nicht von Hand ändern. */\n" + "\n".join(out) + "\n", encoding="utf-8")
print(len(out), "Regeln")
