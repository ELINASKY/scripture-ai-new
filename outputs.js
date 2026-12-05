// Which screen an output window goes to. Pure functions, so they can be tested with imitation monitor setups.
function describe(displays, primaryId) {
  const order = [...displays].sort((a, b) => (a.id === primaryId ? -1 : b.id === primaryId ? 1 : a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y));
  return order.map((d, i) => {
    const sc = d.scaleFactor || 1, pw = Math.round(d.bounds.width * sc), ph = Math.round(d.bounds.height * sc), primary = d.id === primaryId;
    return { id: d.id, name: `Display ${i + 1}${primary ? " (main)" : ""}`, primary, bounds: d.bounds, width: pw, height: ph, scale: sc, hz: d.displayFrequency || 0, label: d.label || "" };
  });
}
// target: "primary", "secondary", "d:<id>", "custom" or "window". Returns where and how to open the window.
function boundsFor(displays, primaryId, target, custom) {
  const list = describe(displays, primaryId), primary = list.find((d) => d.primary) || list[0];
  const win = (d, note) => ({ x: d.bounds.x + 80, y: d.bounds.y + 80, width: 1280, height: 720, full: false, frame: true, displayId: d.id, note });
  if (!primary) return { x: 0, y: 0, width: 1280, height: 720, full: false, frame: true, displayId: 0, note: "No display information." };
  if (target === "window") return win(primary);
  if (target === "custom") { const c = custom || {}; return { x: +c.x || 0, y: +c.y || 0, width: Math.max(160, +c.w || 1280), height: Math.max(90, +c.h || 720), full: false, frame: false, displayId: 0, note: "Custom area" }; }
  let d = null;
  if (target === "secondary") { d = list.find((x) => !x.primary); if (!d) return win(primary, "There is no second display, so a normal window is used."); }
  else if (/^d:/.test(target || "")) { d = list.find((x) => String(x.id) === target.slice(2)); if (!d) return win(primary, "That display is not connected any more, so a normal window is used."); }
  else d = primary;
  return { x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height, full: true, frame: false, displayId: d.id, note: d.name };
}
module.exports = { describe, boundsFor };
