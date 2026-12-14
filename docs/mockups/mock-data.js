// Shared sample data for the three Accountable mockups. Static, for design only.
window.MOCK = {
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  revenueWon: [18500, 24000, 21000, 32500, 28000, 41000, 36500, 44000, 39500, 52000, 47500, 30500],
  dealsWon:  [2, 3, 2, 3, 2, 4, 3, 3, 3, 4, 3, 2],
  dealsLost: [1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 1],
  headline: {
    revenueThisMonth: 30500, revenueLastMonth: 47500,
    openPipeline: 612000, expected: 168450, openDeals: 35,
    overdue: 5, dueSoon: 8
  },
  stages: [
    { key: "new",         name: "New",         prob: 5,   color: "#06D6A0", text: "#047857" },
    { key: "qualified",   name: "Qualified",   prob: 20,  color: "#FFC145", text: "#9A6A00" },
    { key: "proposal",    name: "Proposal",    prob: 40,  color: "#F78C6B", text: "#B4472A" },
    { key: "negotiation", name: "Negotiation", prob: 70,  color: "#118AB2", text: "#0E6F8F" },
    { key: "won",         name: "Won",         prob: 100, color: "#073B4C", text: "#073B4C" },
    { key: "lost",        name: "Lost",        prob: 0,   color: "#8A9BA1", text: "#5E7076" }
  ],
  deals: [
    { stage: "new", name: "Inventory reporting pilot", org: "Harbor Freight Logistics", value: 6500, close: "Feb 27", late: false },
    { stage: "new", name: "Board KPI pack", org: "Northfield Community Fund", value: 4000, close: "Mar 14", late: false },
    { stage: "new", name: "Data warehouse scoping", org: "Pinecrest Software", value: 12000, close: "Mar 31", late: false },
    { stage: "new", name: "Claims data cleanup", org: "Lakeview Health Partners", value: 9500, close: "Jan 30", late: false },
    { stage: "qualified", name: "Patient wait-time dashboard", org: "Riverside Family Clinic", value: 18000, close: "Jan 23", late: false },
    { stage: "qualified", name: "Sales forecasting model", org: "Brightline Manufacturing", value: 24500, close: "Feb 13", late: false },
    { stage: "qualified", name: "Monthly finance reporting", org: "Oakmont Legal Group", value: 8000, close: "Dec 05", late: true },
    { stage: "proposal", name: "Power BI rollout", org: "St. Agnes Hospital", value: 85000, close: "Jan 16", late: false },
    { stage: "proposal", name: "Readmissions analytics", org: "Mercy Valley Health", value: 42000, close: "Feb 06", late: false },
    { stage: "proposal", name: "Fleet cost dashboard", org: "Harbor Freight Logistics", value: 15500, close: "Dec 01", late: true },
    { stage: "negotiation", name: "Revenue cycle reporting", org: "Lakeview Health Partners", value: 56000, close: "Dec 19", late: false },
    { stage: "negotiation", name: "CRM data cleanup", org: "Pinecrest Software", value: 11000, close: "Dec 22", late: false },
    { stage: "negotiation", name: "Quality metrics dashboard", org: "Riverside Family Clinic", value: 22000, close: "Dec 08", late: true },
    { stage: "won", name: "Staffing dashboard", org: "Mercy Valley Health", value: 19500, close: "Dec 09", late: false },
    { stage: "won", name: "Power BI training", org: "Brightline Manufacturing", value: 11000, close: "Dec 03", late: false },
    { stage: "won", name: "Donor reporting", org: "Northfield Community Fund", value: 6000, close: "Nov 21", late: false },
    { stage: "lost", name: "ERP migration audit", org: "Oakmont Legal Group", value: 28000, close: "Dec 02", late: false },
    { stage: "lost", name: "Shipping data model", org: "Harbor Freight Logistics", value: 9000, close: "Nov 14", late: false }
  ],
  // Open pipeline by stage for the funnel (whole board, not just the cards shown).
  funnel: [
    { key: "new", value: 96500, count: 11 },
    { key: "qualified", value: 148000, count: 9 },
    { key: "proposal", value: 221500, count: 9 },
    { key: "negotiation", value: 146000, count: 6 }
  ],
  activity: [
    { type: "stage", text: "Power BI rollout moved from Qualified to Proposal", who: "St. Agnes Hospital", when: "Today, 10:42 AM" },
    { type: "call", text: "Call with Maria Chen about rollout timeline", who: "St. Agnes Hospital", when: "Today, 9:15 AM" },
    { type: "email", text: "Sent revised scope to Tom Alvarez", who: "Lakeview Health Partners", when: "Yesterday, 4:30 PM" },
    { type: "stage", text: "Staffing dashboard moved from Negotiation to Won", who: "Mercy Valley Health", when: "Dec 09, 2:05 PM" },
    { type: "note", text: "Wants Power BI training for 12 staff in January", who: "Brightline Manufacturing", when: "Dec 08, 11:20 AM" },
    { type: "call", text: "Call with Dana Reyes (deleted contact)", who: "Oakmont Legal Group", when: "Dec 05, 3:10 PM" }
  ],
  followUps: {
    overdue: [
      { text: "Send pricing for fleet dashboard", who: "Harbor Freight Logistics", due: "Dec 01" },
      { text: "Chase signed SOW", who: "Riverside Family Clinic", due: "Dec 08" },
      { text: "Book data review call", who: "Oakmont Legal Group", due: "Dec 10" }
    ],
    soon: [
      { text: "Demo readmissions prototype", who: "Mercy Valley Health", due: "Dec 15" },
      { text: "Follow up on board KPI pack", who: "Northfield Community Fund", due: "Dec 17" },
      { text: "Confirm go-live date", who: "Lakeview Health Partners", due: "Dec 19" }
    ]
  }
};

window.fmtMoney = function (n, short) {
  if (short) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + "M";
    if (n >= 1e3) return "$" + Math.round(n / 1e3) + "K";
  }
  return "$" + n.toLocaleString("en-US");
};

// Small SVG helpers so each mockup can draw its own charts.
window.svgLine = function (values, w, h, opts) {
  opts = opts || {};
  var pad = opts.pad || { l: 44, r: 12, t: 12, b: 26 };
  var max = opts.max || Math.ceil(Math.max.apply(null, values) / 10000) * 10000;
  var iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  var x = function (i) { return pad.l + (iw * i) / (values.length - 1); };
  var y = function (v) { return pad.t + ih - (ih * v) / max; };
  var pts = values.map(function (v, i) { return x(i).toFixed(1) + "," + y(v).toFixed(1); });
  var s = '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" height="' + h + '" role="img">';
  for (var g = 0; g <= 4; g++) {
    var gv = (max * g) / 4, gy = y(gv);
    s += '<line x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + gy + '" y2="' + gy + '" stroke="' + (opts.grid || "#E3EAEC") + '"/>';
    s += '<text x="' + (pad.l - 8) + '" y="' + (gy + 4) + '" text-anchor="end" class="axis">' + fmtMoney(gv, true) + "</text>";
  }
  if (opts.area) {
    s += '<defs><linearGradient id="lg' + (opts.id || "") + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + opts.color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + opts.color + '" stop-opacity="0"/></linearGradient></defs>';
    s += '<polygon fill="url(#lg' + (opts.id || "") + ')" points="' + pad.l + "," + (pad.t + ih) + " " + pts.join(" ") + " " + (w - pad.r) + "," + (pad.t + ih) + '"/>';
  }
  s += '<polyline fill="none" stroke="' + opts.color + '" stroke-width="' + (opts.width || 3) + '" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(" ") + '"/>';
  values.forEach(function (v, i) {
    if (opts.dots || i === values.length - 1) s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (i === values.length - 1 ? 5 : 3.5) + '" fill="#fff" stroke="' + opts.color + '" stroke-width="2.5"/>';
  });
  MOCK.months.forEach(function (m, i) { s += '<text x="' + x(i) + '" y="' + (h - 6) + '" text-anchor="middle" class="axis">' + m + "</text>"; });
  return s + "</svg>";
};

window.svgBars = function (a, b, w, h, opts) {
  opts = opts || {};
  var pad = { l: 28, r: 8, t: 10, b: 26 };
  var max = opts.max || 5;
  var iw = w - pad.l - pad.r, ih = h - pad.t - pad.b, slot = iw / a.length, bw = Math.min(12, slot / 3);
  var s = '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" height="' + h + '" role="img">';
  for (var g = 0; g <= max; g++) {
    var gy = pad.t + ih - (ih * g) / max;
    s += '<line x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + gy + '" y2="' + gy + '" stroke="' + (opts.grid || "#E3EAEC") + '"/>';
    s += '<text x="' + (pad.l - 8) + '" y="' + (gy + 4) + '" text-anchor="end" class="axis">' + g + "</text>";
  }
  a.forEach(function (v, i) {
    var cx = pad.l + slot * i + slot / 2;
    var ha = (ih * v) / max, hb = (ih * b[i]) / max;
    s += '<rect x="' + (cx - bw - 1) + '" y="' + (pad.t + ih - ha) + '" width="' + bw + '" height="' + ha + '" rx="3" fill="' + opts.colorA + '"/>';
    s += '<rect x="' + (cx + 1) + '" y="' + (pad.t + ih - hb) + '" width="' + bw + '" height="' + hb + '" rx="3" fill="' + opts.colorB + '"/>';
    s += '<text x="' + cx + '" y="' + (h - 6) + '" text-anchor="middle" class="axis">' + MOCK.months[i] + "</text>";
  });
  return s + "</svg>";
};

window.stageOf = function (key) { return MOCK.stages.filter(function (s) { return s.key === key; })[0]; };
