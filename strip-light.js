/**
 * Strip light calculator: specs, calculations, storage and PDF report.
 * Shared by form.html (customer form) and showprod.html (admin > Strip Light).
 */

// Strip light models, with the values from their datasheets ("Technical Parameters").
// Each family comes in several versions, told apart by their power per metre.
const f15 = (values) => ({ family: "F15", voltage: 24, bendMm: 80, name: `F15 ${values.powerPerMetre}W/m`, ...values });
const f16 = (values) => ({ family: "F16", voltage: 24, bendMm: 120, name: `F16 ${values.powerPerMetre}W/m`, ...values });

const F_MODELS = [
  f16({
    // The datasheet contradicts itself: 16 of 128 LEDs/m is 125 mm, but it states 83.3 mm.
    // The stated length is used until the supplier confirms which value is right.
    id: "f16-8w", powerPerMetre: 8, ledsPerMetre: 128, ledsPerCut: 16, unitCm: 25 / 3,
    cutText: "83.3 mm", led: "2835", singleFeedMax: 10, doubleFeedMax: 20,
  }),
  f16({
    id: "f16", powerPerMetre: 10, ledsPerMetre: 120, ledsPerCut: 2, // id kept from when this was the only model
    cutText: "16.67 mm", led: "2835", singleFeedMax: 10, doubleFeedMax: 20,
  }),
  f16({
    id: "f16-15w", powerPerMetre: 15, ledsPerMetre: 84, ledsPerCut: 7,
    cutText: "83.3 mm", led: "5050", singleFeedMax: 8, doubleFeedMax: 16,
  }),
  f15({
    id: "f15-5w", powerPerMetre: 5, ledsPerMetre: 72, ledsPerCut: 12,
    cutText: "166.7 mm", led: "3528", singleFeedMax: 15, doubleFeedMax: 30,
  }),
  f15({
    id: "f15-10w", powerPerMetre: 10, ledsPerMetre: 72, ledsPerCut: 6,
    cutText: "83.3 mm", led: "3528", singleFeedMax: 15, doubleFeedMax: 30,
    voltageText: "24V DC (Built In Constant Current)",
  }),
  f15({
    id: "f15-12w", powerPerMetre: 12, ledsPerMetre: 60, ledsPerCut: 6,
    cutText: "100 mm", led: "5050", singleFeedMax: 10, doubleFeedMax: 20,
  }),
  f15({
    id: "f15-13w", powerPerMetre: 13, ledsPerMetre: 72, ledsPerCut: 2,
    cutText: "27.7 mm", led: "5050", singleFeedMax: 10, doubleFeedMax: 20,
  }),
  f15({
    id: "f15-15w", powerPerMetre: 15, ledsPerMetre: 84, ledsPerCut: 7,
    cutText: "83.3 mm", led: "5050", singleFeedMax: 8, doubleFeedMax: 16,
  }),
];

// SF15 and SF16 (landscape/facade) have the same versions and values as F15 and F16 (pool).
export const MODELS = [
  ...F_MODELS,
  ...F_MODELS.map((m) => ({ ...m, id: `s${m.id}`, family: `S${m.family}`, name: `S${m.name}` })),
];

// Material and photo of each model.
export const FAMILY_INFO = {
  F15: { material: "PVC", image: "images/strips/f15.jpg" },
  F16: { material: "PVC", image: "images/strips/f16.jpg" },
  SF15: { material: "Silicone", image: "images/strips/f15.jpg" },
  SF16: { material: "Silicone", image: "images/strips/f16.jpg" },
};

export const DEFAULT_MODEL = MODELS.find((m) => m.id === "f16");

/** The model of an item. Records saved before there was a choice have none and are all F16 10W/m. */
export function modelOf(item) {
  return MODELS.find((m) => m.id === item.model) || DEFAULT_MODEL;
}

/** Light colours offered for every model. */
export const COLORS = ["2700K", "3000K", "4000K", "6500K"];

// Not from the datasheet: Cuplighton supplies 350W drivers and loads each one to 250W at most.
export const DRIVER = { ratedW: 350, maxLoadW: 250 };

// Not from the datasheet: taken off the area length before working out the cutting units.
export const CUT_ALLOWANCE_CM = 4;

export const MAX_LENGTH = 10000; // m, guards against typing errors

// Wording of the results and the PDF. The customer form is Thai; admin can export either language.
// The technical parameters are English in both.
const TEXT = {
  th: {
    locale: "th-TH",
    company: "บริษัท",
    project: "ชื่อโครงการ",
    person: "ผู้รับผิดชอบ",
    phone: "เบอร์โทรศัพท์",
    title: "ใบคำนวณไฟเส้น",
    resultsTitle: "ผลการคำนวณ",
    save: "บันทึกเป็น PDF",
    allowPopups: "กรุณาอนุญาตป๊อปอัปของเว็บไซต์นี้เพื่อบันทึก PDF",
    note: `จำนวนหน่วยตัด = (ความยาวพื้นที่เป็น ซม. - ${CUT_ALLOWANCE_CM}) ÷ ความยาวหน่วยตัดของรุ่น ปัดเศษลง โดยคำนวณไฟเส้นแต่ละเส้นเป็นแนวต่อเนื่องแนวเดียว
  กรุณายืนยันแบบสุดท้ายกับ Cuplighton`,
    item: (n, several) => `ไฟเส้นที่ ${n}${several ? " (ค่าต่อ 1 เส้น)" : ""}`,
    total: (count) => `รวมไฟเส้น ${count} เส้น`,
    quantity: "จำนวน",
    strips: (count) => `${count} เส้น`,
    application: "การใช้งาน",
    model: "รุ่น",
    color: "สีของแสง",
    areaLength: "ความยาวพื้นที่",
    railLength: "ความยาวราง",
    stripLength: "ความยาวไฟเส้นที่ต้องใช้",
    cuttingUnits: "จำนวนหน่วยตัด",
    unitsOf: (count, cm) => `${count} (หน่วยละ ${cm} ซม.)`,
    leds: "จำนวน LED ทั้งหมด",
    power: "กำลังไฟรวม",
    current: "กระแสไฟรวมที่ 24V DC",
    driver: `Driver ${DRIVER.ratedW}W (โหลดไม่เกิน ${DRIVER.maxLoadW}W ต่อตัว)`,
    drivers: (count) => `${count} ตัว`,
    sections: "การแบ่งช่วง",
    oneSection: "ต่อเนื่อง 1 ช่วง",
    manySections: (count, metres) => `${count} ช่วง ช่วงละไม่เกิน ${metres} m`,
    feed: "การจ่ายไฟ",
    feedOf: (isDouble, points) => `${isDouble ? "จ่ายไฟสองด้าน" : "จ่ายไฟด้านเดียว"} (${points} จุด)`,
    connector: "หัวต่อสายไฟ",
    assembly: "การประกอบหัวต่อ",
    endCaps: "ฝาปิดปลาย",
    noEndCaps: "ไม่ต้องใช้ เพราะจ่ายไฟทั้งสองด้าน",
    forModel: (family) => `สำหรับ ${family}`,
    remark: "หมายเหตุ",
    setbackAny: (cm) => `ต้องเว้นระยะจากขอบ ${cm} ซม. เนื่องจากหัวต่อนี้ใส่ในรางไม่ได้`,
    setbackSingle: (cm, capCm) => `ต้องเว้นระยะจากขอบ ${cm} ซม. ในด้านที่มีหัวต่อ และ ${capCm} ซม. ในด้านที่มีฝาปิดปลาย เนื่องจากหัวต่อและฝาปิดปลายนี้ใส่ในรางไม่ได้`,
    setbackDouble: (cm) => `ต้องเว้นระยะจากขอบทั้งสองด้าน ด้านละ ${cm} ซม. เนื่องจากหัวต่อนี้ใส่ในรางไม่ได้`,
    setbackSections: (cm) => `ต้องเว้นระยะทั้งสองด้านของทุกช่วง ด้านละ ${cm} ซม. เนื่องจากหัวต่อนี้ใส่ในรางไม่ได้`,
    notForPool: "หัวต่อนี้ไม่รองรับการใช้งานใต้น้ำ กรุณาเลือกหัวต่อสำหรับสระว่ายน้ำ",
  },
  en: {
    locale: "en-GB",
    company: "Company",
    project: "Project name",
    person: "Responsible person",
    phone: "Phone number",
    title: "Strip Light Calculation",
    resultsTitle: "Calculation results",
    save: "Save as PDF",
    allowPopups: "Please allow pop-ups for this site to export the PDF.",
    note: `Cutting units = (area length in cm - ${CUT_ALLOWANCE_CM}) ÷ cutting unit length of the model, rounded down. Each strip light is calculated as one continuous line.
  Please confirm the final design with Cuplighton.`,
    item: (n, several) => `Strip light ${n}${several ? " (values per strip)" : ""}`,
    total: (count) => `Total for ${count} strip lights`,
    quantity: "Quantity",
    strips: (count) => `${count} ${count === "1" ? "strip" : "strips"}`,
    application: "Application",
    model: "Model",
    color: "Light colour",
    areaLength: "Area length",
    railLength: "Rail length",
    stripLength: "Strip length required",
    cuttingUnits: "Cutting units",
    unitsOf: (count, cm) => `${count} (${cm} cm each)`,
    leds: "Total LEDs",
    power: "Total power",
    current: "Total current at 24V DC",
    driver: `Driver ${DRIVER.ratedW}W (max load ${DRIVER.maxLoadW}W each)`,
    drivers: (count) => count,
    sections: "Sections",
    oneSection: "1 continuous run",
    manySections: (count, metres) => `${count} runs, up to ${metres} m each`,
    feed: "Power feed",
    feedOf: (isDouble, points) => `${isDouble ? "Double feed" : "Single feed"} (${points} feed ${points === "1" ? "point" : "points"})`,
    connector: "Power connector",
    assembly: "Connector assembly",
    endCaps: "End caps",
    noEndCaps: "Not needed, both ends are fed",
    forModel: (family) => `for ${family}`,
    remark: "Remark",
    setbackAny: (cm) => `Leave ${cm} cm from the edge, because this connector does not fit in the rail.`,
    setbackSingle: (cm, capCm) => `Leave ${cm} cm from the edge on the connector side and ${capCm} cm on the end cap side, because this connector and its end cap do not fit in the rail.`,
    setbackDouble: (cm) => `Leave ${cm} cm from the edge on both sides, because this connector does not fit in the rail.`,
    setbackSections: (cm) => `Leave ${cm} cm on both sides of every run, because this connector does not fit in the rail.`,
    notForPool: "This connector is not suitable for underwater use. Please choose a pool connector.",
  },
};

/** Cutting unit length in cm, worked out from the LED counts so it is not affected by rounding in the datasheet. */
export function unitCmOf(model) {
  return model.unitCm || (100 * model.ledsPerCut) / model.ledsPerMetre;
}

/** Shortest area in whole centimetres that leaves room for one cutting unit, in metres. */
export function minLengthM(model) {
  return Math.ceil(CUT_ALLOWANCE_CM + unitCmOf(model) - 1e-6) / 100;
}

/** Datasheet table of a model as [title, rows] groups. */
export function specGroups(model) {
  return [
    [model.name, []],
    ["Electrical", [
      ["Input voltage", model.voltageText || `${model.voltage}V DC`],
      ["Power consumption", `${model.powerPerMetre}W/m`],
    ]],
    ["Physical", [
      ["LED count", `${model.ledsPerMetre} LEDs/m`],
      ["Cutting unit", `${model.ledsPerCut} LEDs`],
      ["Cutting unit length", model.cutText],
      ["Minimum bend diameter", `${model.bendMm} mm`],
    ]],
    ["Output", [
      ["LED light", `Epistar SMD LED ${model.led}`],
      ["CRI", ">80, >90"],
      ["Max run length, single feed", `${model.singleFeedMax} m`],
      ["Max run length, double feed", `${model.doubleFeedMax} m`],
      ["Beam angle", "120°"],
      ["Lumen maintenance", "70,000 hours L70 @ 25°C / 50,000 hours L70 @ 50°C"],
    ]],
    ["Temperature ranges", [
      ["Installation", "0°C to 50°C"],
      ["Operating", "-25°C to 50°C"],
    ]],
    ["Dependability", [
      ["Warranty", "3 years"],
      ["IP rating", "IP68, wet location, submersible <2 m"],
    ]],
  ];
}

/** Every different model used by the items, once each. */
export function modelsIn(items) {
  return [...new Set(items.map(modelOf))];
}

// Power connectors for the F16 strip, from the datasheet (pages 3 to 5).
// One is needed at every feed point; an end cap closes each end that is not fed.
const MOULDED = {
  application: "landscape-facade",
  assembly: "ประกอบจากโรงงาน, IP67",
  assemblyEn: "Factory assembled, IP67",
  endCap: "End Cap",
};

// Pool connectors come in two housings, each with its own end cap.
const POOL_V1 = {
  application: "pool",
  assembly: "ประกอบจากโรงงาน, IP69 + IP68",
  assemblyEn: "Factory assembled, IP69 + IP68",
  endCap: "End Cap for MJ-16PLV1",
};
const POOL = {
  ...POOL_V1,
  endCap: "End Cap for MJ-16PL",
  // Neither the connector nor its end cap fits in the rail, so both need space.
  setbackCm: 4,
  endCapSetbackCm: 3,
};

export const CONNECTORS = [
  { id: "direct", name: "Direct Entry", model: "MJ-16-A-D", detail: "สายออกตรงจากปลายเส้น", ...MOULDED },
  { id: "side", name: "Side Entry", model: "MJ-16-A-S", detail: "สายออกด้านข้าง", ...MOULDED },
  { id: "bottom", name: "Bottom Entry", model: "MJ-16-A-B", detail: "สายออกด้านล่าง", ...MOULDED },
  { id: "l-shape", name: "L Shape Entry", model: "MJ-16-A-L", detail: "สายพับกลับใต้ไฟเส้น", ...MOULDED },
  // No longer offered; kept so that earlier submissions still show their connector.
  {
    id: "diy-snap",
    application: "landscape-facade",
    retired: true,
    name: "DIY Snap",
    model: "DIY-SN-FR-16-D-01/02-A",
    detail: "แบบกดล็อก",
    assembly: "ประกอบหน้างาน",
    assemblyEn: "Fitted on site",
    endCap: "DIY Snap End Cap (DIY-SN-END-16-D-01/02)",
  },
  {
    id: "diy-screw",
    application: "landscape-facade",
    retired: true,
    name: "DIY Screw",
    model: "DIY-SC-FR-16-D-01/02-A",
    detail: "แบบยึดด้วยสกรู",
    assembly: "ประกอบหน้างาน",
    assemblyEn: "Fitted on site",
    endCap: "DIY Screw End Cap (DIY-SC-END-16)",
  },
  { id: "pool-v1-direct", name: "Direct Entry V1", model: "MJ-16PLV1-A-D", detail: "ตัวเรือนแบบบาง สายออกตรงจากปลายเส้น", ...POOL_V1 },
  { id: "pool-v1-bottom", name: "Bottom Entry V1", model: "MJ-16PLV1-A-B", detail: "ตัวเรือนแบบบาง สายออกด้านล่าง", ...POOL_V1 },
  { id: "pool-direct", name: "Direct Entry", model: "MJ-16PL-A-D", detail: "สายออกตรงจากปลายเส้น", ...POOL },
  { id: "pool-side", name: "Side Entry", model: "MJ-16PL-A-S", detail: "สายออกด้านข้าง", ...POOL },
  { id: "pool-bottom", name: "Bottom Entry", model: "MJ-16PL-A-B", detail: "สายออกด้านล่าง", ...POOL },
];

export function connectorsFor(applicationId) {
  return CONNECTORS.filter((c) => c.application === applicationId && !c.retired);
}

export function findConnector(id) {
  return CONNECTORS.find((c) => c.id === id) || null;
}

// Where the strip light will be used. This decides which models and connectors are offered.
export const APPLICATIONS = [
  { id: "pool", name: "สระว่ายน้ำ", nameEn: "Pool", families: ["F15", "F16"] },
  { id: "landscape-facade", name: "แลนด์สเคป/ฟาซาด", nameEn: "Landscape/Facade", families: ["SF15", "SF16"] },
];

export function findApplication(id) {
  return APPLICATIONS.find((a) => a.id === id) || null;
}

// The connector codes we have are for the 16 mm wide strips, so F15 and SF15 must not show them.
const is15 = (family) => /15$/.test(family || "");

/** Model code of a connector, or which strip it must fit when the code is not known. */
export function connectorCode(connector, family, t = TEXT.th) {
  return is15(family) ? t.forModel(family) : connector.model;
}

function connectorLabel(connector, model, t) {
  return `${connector.name} (${connectorCode(connector, model.family, t)})`;
}

function endCapLabel(connector, model, t) {
  if (!is15(model.family)) return connector.endCap;
  const name = connector.endCap.includes("PLV1") ? "End Cap V1" : connector.endCap.split(/ \(| for /)[0];
  return `${name} ${t.forModel(model.family)}`;
}

/** Calculate one continuous line of strip light. Returns null if the length is invalid or too short for one unit. */
export function calculate(lengthM, model = DEFAULT_MODEL) {
  const length = Number(lengthM);
  if (!Number.isFinite(length) || length <= 0 || length > MAX_LENGTH) return null;

  const unitsPerMetre = 100 / unitCmOf(model);
  // The strip can only be cut between units, so round down to whole ones.
  // The tiny offset stops floating point noise from losing a unit.
  const cuttingUnits = Math.floor((length * 100 - CUT_ALLOWANCE_CM) / unitCmOf(model) + 1e-6);
  if (cuttingUnits < 1) return null;
  const supplyLength = cuttingUnits / unitsPerMetre;

  const powerW = supplyLength * model.powerPerMetre;
  const sections = Math.ceil(cuttingUnits / (model.doubleFeedMax * unitsPerMetre) - 1e-9);
  const longestSection = Math.ceil(cuttingUnits / sections) / unitsPerMetre;
  const feed = longestSection > model.singleFeedMax + 1e-9 ? "Double feed" : "Single feed";

  const feedPoints = sections * (feed === "Double feed" ? 2 : 1);

  return {
    supplyLength,
    cuttingUnits,
    ledCount: Math.round(supplyLength * model.ledsPerMetre),
    powerW,
    currentA: powerW / model.voltage,
    sections,
    longestSection,
    feed,
    feedPoints,
    endCaps: sections * 2 - feedPoints,
  };
}

export function formatNumber(value, decimals = 2) {
  return Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: decimals });
}

/** Drivers for one strip light: exactly 250W still needs one, anything above needs another. */
export function driverCount(powerW) {
  return Math.ceil(Number(powerW || 0) / DRIVER.maxLoadW - 1e-9);
}

const driverRow = (count, t) => [t.driver, t.drivers(formatNumber(count))];

/** Calculated values as [label, text] pairs, used on screen and in the PDF. */
function resultRows(r, model, t) {
  return [
    [t.stripLength, `${formatNumber(r.supplyLength, 3)} m`],
    [t.cuttingUnits, t.unitsOf(formatNumber(r.cuttingUnits), formatNumber(unitCmOf(model), 3))],
    [t.leds, formatNumber(r.ledCount)],
    [t.power, `${formatNumber(r.powerW)} W`],
    [t.current, `${formatNumber(r.currentA)} A`],
    driverRow(driverCount(r.powerW), t),
    [t.sections, Number(r.sections) === 1
      ? t.oneSection
      : t.manySections(formatNumber(r.sections), formatNumber(r.longestSection, 3))],
    [t.feed, t.feedOf(r.feed === "Double feed", formatNumber(r.feedPoints))],
  ];
}

/** Setback remark for connectors that do not fit in the rail. */
export function connectorRemark(connectorId, r, t = TEXT.th) {
  const { setbackCm: cm, endCapSetbackCm: capCm } = findConnector(connectorId) || {};
  if (!cm) return "";
  if (r?.feed === "Double feed") return Number(r.sections) > 1 ? t.setbackSections(cm) : t.setbackDouble(cm);
  if (r?.feed === "Single feed") return t.setbackSingle(cm, capCm);
  return t.setbackAny(cm);
}

/**
 * Rail length in metres: the area length, minus the space left at each connector and
 * end cap that does not fit in the rail. Null until a connector has been chosen.
 */
export function railLength({ lengthM, connector: connectorId, results }) {
  const connector = findConnector(connectorId);
  if (!connector || !results) return null;
  const setbackCm = Number(results.feedPoints || 0) * (connector.setbackCm || 0)
    + Number(results.endCaps || 0) * (connector.endCapSetbackCm || 0);
  return Math.max(0, Number(lengthM) - setbackCm / 100);
}

/** Connector and end cap quantities. Empty when no connector has been chosen. */
function connectorRows(r, connectorId, model, t) {
  const connector = findConnector(connectorId);
  if (!connector) return [];
  const remark = connectorRemark(connectorId, r, t);
  return [
    [t.connector, `${formatNumber(r.feedPoints)} × ${connectorLabel(connector, model, t)}`],
    [t.assembly, t === TEXT.en ? connector.assemblyEn : connector.assembly],
    [t.endCaps, Number(r.endCaps) > 0
      ? `${formatNumber(r.endCaps)} × ${endCapLabel(connector, model, t)}`
      : t.noEndCaps],
    ...(remark ? [[t.remark, remark]] : []),
  ];
}

/** The strip lights in a record. Early records held a single one directly on the record. */
export function recordItems(record) {
  if (Array.isArray(record.items)) return record.items;
  return [{ lengthM: record.lengthM, connector: record.connector, results: record.results }];
}

/** How many identical strip lights an item stands for. Early records have no quantity. */
export function quantityOf(item) {
  return Math.max(1, Math.floor(Number(item.quantity) || 1));
}

const sumItems = (items, valueOf) =>
  items.reduce((sum, item) => sum + quantityOf(item) * Number(valueOf(item) || 0), 0);

export function totalOf(items, key) {
  return sumItems(items, (item) => item.results?.[key]);
}

/** Totals over several strip lights, with connectors and end caps counted per type. */
function totalRows(items, t) {
  const count = (key, nameOf) => {
    const totals = new Map();
    items.forEach((item) => {
      const connector = findConnector(item.connector);
      const quantity = quantityOf(item) * Number(item.results?.[key] || 0);
      if (connector && quantity > 0) {
        const name = nameOf(connector, modelOf(item), t);
        totals.set(name, (totals.get(name) || 0) + quantity);
      }
    });
    return [...totals].map(([name, quantity]) => `${formatNumber(quantity)} × ${name}`);
  };
  const railsKnown = items.every((item) => railLength(item) !== null);
  return [
    // Left out until every strip light has a connector, so it is never a partial total.
    ...(railsKnown ? [[t.railLength, `${formatNumber(sumItems(items, railLength), 3)} m`]] : []),
    [t.stripLength, `${formatNumber(totalOf(items, "supplyLength"), 3)} m`],
    [t.leds, formatNumber(totalOf(items, "ledCount"))],
    [t.power, `${formatNumber(totalOf(items, "powerW"))} W`],
    [t.current, `${formatNumber(totalOf(items, "currentA"))} A`],
    driverRow(sumItems(items, (item) => driverCount(item.results?.powerW)), t),
    ...count("feedPoints", connectorLabel).map((text) => [t.connector, text]),
    ...count("endCaps", endCapLabel).map((text) => [t.endCaps, text]),
  ];
}

/** Results as [title, rows] groups: one per item, for a single strip light, then totals if there are several. */
export function resultGroups(items, t = TEXT.th) {
  const groups = items.map((item, i) => {
    const application = findApplication(item.application);
    const rail = railLength(item);
    const quantity = quantityOf(item);
    const model = modelOf(item);
    const { material } = FAMILY_INFO[model.family];
    return [
      t.item(item.number || i + 1, quantity > 1),
      [
        [t.quantity, t.strips(formatNumber(quantity))],
        ...(application ? [[t.application, t === TEXT.en ? application.nameEn : application.name]] : []),
        [t.model, material ? `${model.name} (${material})` : model.name],
        ...(item.color ? [[t.color, item.color]] : []),
        [t.areaLength, `${formatNumber(item.lengthM, 3)} m`],
        ...(rail === null ? [] : [[t.railLength, `${formatNumber(rail, 3)} m`]]),
        ...resultRows(item.results || {}, model, t),
        ...connectorRows(item.results || {}, item.connector, model, t),
        // Only for forms saved before the pool connectors were added.
        ...(item.application === "pool" && findConnector(item.connector)?.application !== "pool"
          ? [[t.remark, t.notForPool]]
          : []),
      ],
    ];
  });
  const count = sumItems(items, () => 1);
  if (count > 1) groups.push([t.total(formatNumber(count)), totalRows(items, t)]);
  return groups;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// ── Storage (Firestore, same project as products and quotations) ──

const COLLECTION = "stripLights";

const firebaseConfig = {
  apiKey: "AIzaSyD8JyqoRLjwn93CsL9iOkZ8w79VT2OU5VI",
  authDomain: "cuplighton-72192.firebaseapp.com",
  projectId: "cuplighton-72192",
  storageBucket: "cuplighton-72192.firebasestorage.app",
  messagingSenderId: "60391723671",
  appId: "1:60391723671:web:fc2b7b509b99b595f74fd2",
};

// Firestore Lite reports network errors instead of queueing writes forever,
// so a customer is never left waiting. Loaded on demand: the calculator
// still works if Firebase cannot be reached.
async function firestore() {
  const [appSdk, sdk] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-lite.js"),
  ]);
  const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(firebaseConfig);
  return { sdk, db: sdk.getFirestore(app) };
}

/** Reference to show. Earlier records were saved as "SL-<date>-<code>"; they get the company name in front too. */
export function referenceOf(record) {
  const old = /^SL-(\d{8}-[0-9A-F]{4})$/.exec(record.reference ?? "");
  return old && record.company ? `${record.company}-${old[1]}` : record.reference;
}

/** Build a record from items of { application, model, color, quantity, lengthM, connector }. Its id is fixed here, so retrying a failed save cannot create a duplicate. */
export function createRecord({ company, projectName, responsiblePerson, phone, items }) {
  const now = new Date();
  const id = crypto.randomUUID();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0")).join("");
  return {
    id,
    reference: `${company}-${day}-${id.slice(0, 4).toUpperCase()}`,
    company,
    projectName,
    responsiblePerson,
    phone,
    items: items.map(({ application, model, color, quantity, lengthM, connector }) => ({
      application,
      model: modelOf({ model }).id,
      color: color || "",
      quantity: quantityOf({ quantity }),
      lengthM: Number(lengthM),
      connector,
      results: calculate(lengthM, modelOf({ model })),
    })),
    createdAt: now.toISOString(),
  };
}

export async function saveRecord(record) {
  const { sdk, db } = await firestore();
  await sdk.setDoc(sdk.doc(db, COLLECTION, record.id), record);
}

export async function listRecords() {
  const { sdk, db } = await firestore();
  const snap = await sdk.getDocs(sdk.collection(db, COLLECTION));
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function deleteRecord(id) {
  const { sdk, db } = await firestore();
  await sdk.deleteDoc(sdk.doc(db, COLLECTION, id));
}

// ── PDF report (print preview window, like the quotation export) ──

/** Browsers name the PDF after the page title: the company name, without characters that files cannot have. */
function fileName(record, lang) {
  const company = String(record.company ?? "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^[\s.-]+|[\s.-]+$/g, "");
  return (company || record.reference) + (lang === "en" ? "_EN" : "");
}

/** The report as a page. lang is "th" or "en". */
export function reportHtml(record, lang = "th") {
  const t = TEXT[lang];
  const row = ([label, value]) =>
    `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`;
  const details = [
    [t.company, record.company],
    [t.project, record.projectName],
    [t.person, record.responsiblePerson],
    ...(record.phone ? [[t.phone, record.phone]] : []),
  ];
  const date = new Date(record.createdAt);
  const dateText = Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric" });
  const logo = new URL("images/logo/export-logo.png", import.meta.url).href;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(fileName(record, lang))}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Prompt:wght@400;600;700&display=swap');
  @page { size: A4 portrait; margin: 8mm 15mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #525659; color: #000; font: 12px/1.4 'Inter', 'Prompt', Arial, sans-serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .toolbar { display: flex; justify-content: space-between; align-items: center; padding: 10px 24px;
    background: #323639; color: #fff; position: sticky; top: 0; }
  .toolbar button { padding: 8px 16px; border: 0; border-radius: 4px; background: #FFC107; font-weight: 600; cursor: pointer; }
  .page { width: 210mm; max-width: 100%; min-height: 297mm; margin: 24px auto; padding: 12mm 15mm; background: #fff; }
  header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
  header img { height: 52px; }
  .meta { text-align: right; max-width: 60%; overflow-wrap: anywhere; }
  h1 { font-size: 22px; margin: 0 0 12px; }
  h2 { font-size: 13px; margin: 16px 0 4px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 4px 10px; border-bottom: 1px solid #ddd; vertical-align: top; overflow-wrap: anywhere; }
  td:first-child { width: 45%; }
  .results td:last-child { font-weight: 700; }
  .results + .results { margin-top: 10px; }
  .results, tr { break-inside: avoid; }
  h2 { break-after: avoid; }
  th { text-align: left; background: #85878a; color: #fff; padding: 4px 10px; }
  .note { margin-top: 12px; font-size: 10.5px; color: #444; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .page { width: auto; min-height: 0; margin: 0; padding: 0; }
    body { font-size: 10.5px; }
    header { margin-bottom: 8px; }
    header img { height: 42px; }
    h1 { margin-bottom: 8px; }
    h2 { margin-top: 8px; }
    td, th { padding-top: 1px; padding-bottom: 1px; }
  }
</style>
</head>
<body>
<div class="toolbar"><span>${escapeHtml(referenceOf(record))}</span><button onclick="window.print()">${t.save}</button></div>
<div class="page">
  <header>
    <img src="${escapeHtml(logo)}" alt="Cup lighton">
    <div class="meta"><strong>${escapeHtml(referenceOf(record))}</strong><br>${escapeHtml(dateText)}</div>
  </header>
  <h1>${t.title}</h1>
  <table>${details.map(row).join("")}</table>
  <h2>${t.resultsTitle}</h2>
  ${resultGroups(recordItems(record), t).map(([title, rows]) =>
    `<table class="results"><tr><th colspan="2">${escapeHtml(title)}</th></tr>${rows.map(row).join("")}</table>`).join("")}
  <h2 lang="en">Technical Parameters</h2>
  <table class="specs" lang="en">${modelsIn(recordItems(record)).flatMap(specGroups).map(([group, rows]) =>
    `<tr><th colspan="2">${escapeHtml(group)}</th></tr>${rows.map(row).join("")}`).join("")}</table>
  <p class="note">${t.note}</p>
</div>
<script>
  window.addEventListener("load", () => document.fonts.ready.then(() => window.print()));
<\/script>
</body>
</html>`;
}

/** Call directly from a click handler, otherwise browsers block the window. */
export function openReport(record, lang = "th") {
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) {
    alert(TEXT[lang].allowPopups);
    return;
  }
  win.document.write(reportHtml(record, lang));
  win.document.close();
}
