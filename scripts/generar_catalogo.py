#!/usr/bin/env python3
"""Regenera el catálogo sin reutilizar los IDs de productos retirados."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
folder = root / "data" / "products"
output = root / "data" / "products.json"
paths = sorted(folder.glob("*.json"))
if not output.exists() and not folder.is_dir():
    raise SystemExit("ERROR: no se encuentra la estructura del catálogo")
# Se admite un catálogo vacío: las posiciones históricas se conservan como retiradas.

items = {}
for path in paths:
    item = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(item, dict):
        raise SystemExit(f"ERROR: {path} no contiene un producto JSON")
    if "_retired" in item or "_catalogSource" in item:
        raise SystemExit(f"ERROR: campos internos encontrados en {path}")
    items[path.name] = item

previous = json.loads(output.read_text(encoding="utf-8")) if output.exists() else []
if not isinstance(previous, list):
    raise SystemExit("ERROR: el catálogo previo debe ser una lista")

# Solo se migra una lista previa sin IDs cuando se puede verificar el orden exacto.
if previous and not any("_catalogSource" in p or p.get("_retired") for p in previous if isinstance(p, dict)):
    if list(items.values()) != previous:
        raise SystemExit("ERROR: no se puede verificar el orden del catálogo anterior")
    previous = [{**item, "_catalogSource": name} for name, item in items.items()]

result = [{"_retired": True} for _ in previous]
used = set()
for i, old in enumerate(previous):
    if not isinstance(old, dict):
        raise SystemExit("ERROR: entrada de catálogo previa inválida")
    if old.get("_retired"):
        continue
    name = old.get("_catalogSource")
    if not isinstance(name, str) or name in used:
        raise SystemExit("ERROR: ID de origen ausente o duplicado")
    used.add(name)
    if name in items:
        result[i] = {**items.pop(name), "_catalogSource": name}

for name, item in items.items():
    result.append({**item, "_catalogSource": name})

output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Catálogo generado: {sum(not p.get('_retired') for p in result)} productos activos; {len(result)} posiciones reservadas")
