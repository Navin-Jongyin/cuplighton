// Admin-only: the "Colors" section of the add and edit product forms.
//
// Each color has a name, a swatch and the photos that show it. A photo may
// belong to several colors, or to none. Saved on the product document as:
//
//   colors: [{ name: "Matte Black", hex: "#1e1e1e", images: ["<original URL>", ...] }]
//
// A photo is identified by its URL once uploaded, or by its File object while
// it is still waiting to be uploaded.

const HEX = /^#[0-9a-f]{6}$/i;

// `getPhotos` returns the form's current photos: [{ key: url | File, src }].
// `src` is only needed for uploaded photos; Files get a local preview.
export function createColorEditor(container, getPhotos) {
  let colors = []; // [{ name, hex, photos: Set of keys }]
  const previews = new Map(); // File -> object URL

  const list = document.createElement("div");
  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn btn-outline btn-sm";
  addBtn.textContent = "+ Add color";
  addBtn.addEventListener("click", () => {
    colors.push({ name: "", hex: "#1e1e1e", photos: new Set() });
    render();
    list.lastElementChild.querySelector(".color-name").focus();
  });
  container.append(list, addBtn);

  function sourceOf(photo) {
    if (!(photo.key instanceof File)) return photo.src;
    if (!previews.has(photo.key)) previews.set(photo.key, URL.createObjectURL(photo.key));
    return previews.get(photo.key);
  }

  function renderRow(color, index, photos) {
    const row = document.createElement("div");
    row.className = "color-row";

    const head = document.createElement("div");
    head.className = "color-row-head";

    const swatch = document.createElement("input");
    swatch.type = "color";
    swatch.className = "color-swatch-input";
    swatch.value = color.hex;
    swatch.setAttribute("aria-label", "Swatch color");
    swatch.addEventListener("input", () => { color.hex = swatch.value; });

    const name = document.createElement("input");
    name.className = "color-name";
    name.placeholder = "Color name, e.g., Matte Black";
    name.setAttribute("aria-label", "Color name");
    name.value = color.name;
    name.addEventListener("input", () => { color.name = name.value; });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn btn-danger btn-sm";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => { colors.splice(index, 1); render(); });

    head.append(swatch, name, remove);
    row.appendChild(head);

    const hint = document.createElement("p");
    hint.className = "color-hint";
    hint.textContent = photos.length
      ? "Click the photos that show this color:"
      : "Add product images first, then choose the ones that show this color.";
    row.appendChild(hint);

    const grid = document.createElement("div");
    grid.className = "color-photos";
    photos.forEach((photo, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "color-photo";
      btn.setAttribute("aria-label", `Photo ${i + 1}`);
      btn.setAttribute("aria-pressed", String(color.photos.has(photo.key)));
      const img = document.createElement("img");
      img.src = sourceOf(photo) || "data:,";
      img.alt = "";
      btn.appendChild(img);
      btn.addEventListener("click", () => {
        if (!color.photos.delete(photo.key)) color.photos.add(photo.key);
        btn.setAttribute("aria-pressed", String(color.photos.has(photo.key)));
      });
      grid.appendChild(btn);
    });
    row.appendChild(grid);
    return row;
  }

  // Call whenever the form's photos change: forgets photos that were removed.
  function render() {
    const photos = getPhotos();
    const keys = new Set(photos.map(p => p.key));
    colors.forEach(c => c.photos.forEach(key => { if (!keys.has(key)) c.photos.delete(key); }));
    previews.forEach((url, file) => {
      if (!keys.has(file)) { URL.revokeObjectURL(url); previews.delete(file); }
    });
    list.replaceChildren(...colors.map((c, i) => renderRow(c, i, photos)));
  }

  return {
    refresh: render,

    // Loads a product's saved colors (or none).
    set(saved) {
      colors = (Array.isArray(saved) ? saved : []).map(c => ({
        name: String(c?.name || ""),
        hex: HEX.test(c?.hex) ? c.hex : "#1e1e1e",
        photos: new Set(Array.isArray(c?.images) ? c.images : []),
      }));
      render();
    },

    // A message for the admin when the colors cannot be saved, else "".
    problem() {
      const names = colors.map(c => c.name.trim().toLowerCase());
      if (names.some(n => !n)) return "Please give every color a name, or remove it.";
      if (new Set(names).size !== names.length) return "Two colors have the same name.";
      return "";
    },

    // The `colors` to save. `uploaded` maps each uploaded File to its URL.
    // Photos keep the order they have in the product.
    value(uploaded = new Map()) {
      const order = getPhotos().map(p => p.key);
      return colors.map(c => ({
        name: c.name.trim(),
        hex: c.hex,
        images: order.filter(key => c.photos.has(key))
          .map(key => (key instanceof File ? uploaded.get(key) : key))
          .filter(Boolean),
      }));
    },
  };
}
