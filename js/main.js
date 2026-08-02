/* CS 416 narrative visualization - interactive slideshow
   Built with scenes, annotations, parameters, and triggers. */

const WIDTH = 900;
const HEIGHT = 420;
const MARGIN = { top: 30, right: 30, bottom: 40, left: 70 };

// parameters (state of the narrative viz)
const state = {
  sceneIndex: 0,
  selectedCountry: "US",
  data: [],
  byCountry: new Map(),
};

const FOCUS_COUNTRIES = [
  "US", "India", "Brazil", "France", "Germany",
  "United Kingdom", "Italy", "Spain", "Japan", "Korea, South",
];

// simple color list - nothing fancy
const colorScale = d3.scaleOrdinal()
  .domain(["World"].concat(FOCUS_COUNTRIES))
  .range(d3.schemeTableau10);

const scenes = [
  {
    title: "Scene 1: Early 2020 cumulative cases",
    caption: "World cumulative confirmed cases during 2020. Cases start low and rise through the year.",
  },
  {
    title: "Scene 2: Weekly new cases over time",
    caption: "Same world data, but as weekly new cases. Shows separate waves - the early 2022 peak is much larger than earlier ones.",
  },
  {
    title: "Scene 3: Top countries by total cases",
    caption: "Final cumulative totals for selected countries (as of the last date in the data). The US is highest.",
  },
  {
    title: "Scene 4: Explore one country",
    caption: "Choose a country below. Hover the line for weekly values. This is the free-exploration step of the slideshow.",
  },
];

const parseDate = d3.timeParse("%Y-%m-%d");
const fmtDate = d3.timeFormat("%b %Y");
const fmtNum = d3.format(",.0f");
const fmtCompact = d3.format(".2s");

const svg = d3.select("#chart");
const tooltip = d3.select("#tooltip");

function clearChart() {
  svg.selectAll("*").remove();
  tooltip.attr("hidden", true);
}

function seriesFor(country) {
  return (state.byCountry.get(country) || [])
    .slice()
    .sort((a, b) => a.date - b.date);
}

function findClosest(series, targetDate) {
  let best = series[0];
  let bestDist = Infinity;
  for (const d of series) {
    const dist = Math.abs(d.date - targetDate);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

function drawAxes(g, x, y, innerW, innerH, yLabel) {
  g.append("g")
    .attr("class", "axis")
    .attr("transform", "translate(0," + innerH + ")")
    .call(d3.axisBottom(x).ticks(6));

  g.append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(y).ticks(5).tickFormat(fmtCompact));

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerH / 2)
    .attr("y", -50)
    .attr("text-anchor", "middle")
    .attr("font-size", 11)
    .text(yLabel);
}

// annotations show with the scene (not only on hover)
function addAnnotation(g, x, y, pt, text, opt) {
  opt = opt || {};
  const dx = opt.dx != null ? opt.dx : 16;
  const dy = opt.dy != null ? opt.dy : -24;
  const x1 = x(pt.date);
  const y1 = y(pt.value);

  g.append("circle")
    .attr("cx", x1)
    .attr("cy", y1)
    .attr("r", 4)
    .attr("fill", "red");

  g.append("line")
    .attr("x1", x1)
    .attr("y1", y1)
    .attr("x2", x1 + dx * 0.4)
    .attr("y2", y1 + dy * 0.5)
    .attr("stroke", "#333");

  g.append("text")
    .attr("class", "anno-label")
    .attr("x", x1 + dx)
    .attr("y", y1 + dy)
    .attr("text-anchor", opt.anchor || "start")
    .text(text);
}

function showTip(event, html) {
  const box = document.getElementById("chart-wrap").getBoundingClientRect();
  tooltip
    .html(html)
    .attr("hidden", null)
    .style("left", (event.clientX - box.left + 10) + "px")
    .style("top", (event.clientY - box.top - 8) + "px");
}

function hideTip() {
  tooltip.attr("hidden", true);
}

function drawTakeoff() {
  const world = seriesFor("World").filter(function (d) {
    return d.date <= parseDate("2020-12-31");
  });

  const innerW = WIDTH - MARGIN.left - MARGIN.right;
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  const g = svg.append("g")
    .attr("transform", "translate(" + MARGIN.left + "," + MARGIN.top + ")");

  const x = d3.scaleTime()
    .domain(d3.extent(world, function (d) { return d.date; }))
    .range([0, innerW]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(world, function (d) { return d.confirmed; })])
    .nice()
    .range([innerH, 0]);

  drawAxes(g, x, y, innerW, innerH, "Cumulative confirmed cases");

  g.append("path")
    .datum(world)
    .attr("fill", "none")
    .attr("stroke", "steelblue")
    .attr("stroke-width", 2)
    .attr("d", d3.line()
      .x(function (d) { return x(d.date); })
      .y(function (d) { return y(d.confirmed); }));

  const march = findClosest(world, parseDate("2020-03-11"));
  const oneM = world.find(function (d) { return d.confirmed >= 1000000; })
    || findClosest(world, parseDate("2020-04-03"));
  const end = world[world.length - 1];

  addAnnotation(g, x, y,
    { date: march.date, value: march.confirmed },
    "Mar 2020: ~" + fmtCompact(march.confirmed) + " cases",
    { dx: 20, dy: -30 });

  addAnnotation(g, x, y,
    { date: oneM.date, value: oneM.confirmed },
    "Passed 1M confirmed",
    { dx: 14, dy: 28 });

  addAnnotation(g, x, y,
    { date: end.date, value: end.confirmed },
    "End of 2020: " + fmtCompact(end.confirmed),
    { dx: -10, dy: -18, anchor: "end" });

  g.selectAll(".hit")
    .data(world)
    .join("circle")
    .attr("cx", function (d) { return x(d.date); })
    .attr("cy", function (d) { return y(d.confirmed); })
    .attr("r", 5)
    .attr("fill", "transparent")
    .on("mousemove", function (event, d) {
      showTip(event, "World<br>" + fmtDate(d.date) + "<br>" + fmtNum(d.confirmed));
    })
    .on("mouseleave", hideTip);
}

function drawWaves() {
  const world = seriesFor("World");
  const innerW = WIDTH - MARGIN.left - MARGIN.right;
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  const g = svg.append("g")
    .attr("transform", "translate(" + MARGIN.left + "," + MARGIN.top + ")");

  const x = d3.scaleTime()
    .domain(d3.extent(world, function (d) { return d.date; }))
    .range([0, innerW]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(world, function (d) { return d.new_cases; })])
    .nice()
    .range([innerH, 0]);

  drawAxes(g, x, y, innerW, innerH, "New confirmed cases (weekly)");

  g.append("path")
    .datum(world)
    .attr("fill", "none")
    .attr("stroke", "steelblue")
    .attr("stroke-width", 2)
    .attr("d", d3.line()
      .x(function (d) { return x(d.date); })
      .y(function (d) { return y(d.new_cases); }));

  const winter = findClosest(world, parseDate("2021-01-11"));
  const spring = findClosest(world, parseDate("2021-04-28"));
  const omicron = world.reduce(function (a, b) {
    return a.new_cases > b.new_cases ? a : b;
  });

  addAnnotation(g, x, y,
    { date: winter.date, value: winter.new_cases },
    "Winter 20-21 wave",
    { dx: -8, dy: -28, anchor: "end" });

  addAnnotation(g, x, y,
    { date: spring.date, value: spring.new_cases },
    "Spring 2021 peak",
    { dx: 10, dy: -26 });

  addAnnotation(g, x, y,
    { date: omicron.date, value: omicron.new_cases },
    "Omicron peak: " + fmtCompact(omicron.new_cases) + "/week",
    { dx: -12, dy: 22, anchor: "end" });

  g.selectAll(".hit")
    .data(world)
    .join("circle")
    .attr("cx", function (d) { return x(d.date); })
    .attr("cy", function (d) { return y(d.new_cases); })
    .attr("r", 5)
    .attr("fill", "transparent")
    .on("mousemove", function (event, d) {
      showTip(event, "World new cases<br>" + fmtDate(d.date) + "<br>" + fmtNum(d.new_cases));
    })
    .on("mouseleave", hideTip);
}

function drawLeaders() {
  const latest = d3.max(state.data, function (d) { return d.date; });
  const rows = FOCUS_COUNTRIES.map(function (c) {
    const s = seriesFor(c);
    const last = s[s.length - 1];
    return { country: c, confirmed: last.confirmed };
  }).sort(function (a, b) { return b.confirmed - a.confirmed; });

  const innerW = WIDTH - MARGIN.left - MARGIN.right;
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  const g = svg.append("g")
    .attr("transform", "translate(" + MARGIN.left + "," + MARGIN.top + ")");

  const x = d3.scaleLinear()
    .domain([0, d3.max(rows, function (d) { return d.confirmed; })])
    .nice()
    .range([0, innerW]);

  const y = d3.scaleBand()
    .domain(rows.map(function (d) { return d.country; }))
    .range([0, innerH])
    .padding(0.2);

  g.append("g")
    .attr("class", "axis")
    .attr("transform", "translate(0," + innerH + ")")
    .call(d3.axisBottom(x).ticks(5).tickFormat(fmtCompact));

  g.append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(y));

  g.selectAll("rect")
    .data(rows)
    .join("rect")
    .attr("x", 0)
    .attr("y", function (d) { return y(d.country); })
    .attr("height", y.bandwidth())
    .attr("width", function (d) { return x(d.confirmed); })
    .attr("fill", function (d) { return colorScale(d.country); })
    .on("mousemove", function (event, d) {
      showTip(event, d.country + "<br>" + fmtNum(d.confirmed) + "<br>" + fmtDate(latest));
    })
    .on("mouseleave", hideTip);

  // always-visible annotations on the chart
  const us = rows.find(function (d) { return d.country === "US"; });
  g.append("text")
    .attr("class", "anno-label")
    .attr("x", x(us.confirmed) - 6)
    .attr("y", y(us.country) + y.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#fff")
    .text("US highest: " + fmtNum(us.confirmed));

  g.append("text")
    .attr("class", "anno-label")
    .attr("x", innerW)
    .attr("y", -8)
    .attr("text-anchor", "end")
    .text("India is 2nd; several European countries also in the top group");
}

function drawExplore() {
  const country = state.selectedCountry;
  const series = seriesFor(country);
  const innerW = WIDTH - MARGIN.left - MARGIN.right;
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  const g = svg.append("g")
    .attr("transform", "translate(" + MARGIN.left + "," + MARGIN.top + ")");

  const x = d3.scaleTime()
    .domain(d3.extent(series, function (d) { return d.date; }))
    .range([0, innerW]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(series, function (d) { return d.confirmed; })])
    .nice()
    .range([innerH, 0]);

  drawAxes(g, x, y, innerW, innerH, "Cumulative cases (" + country + ")");

  g.append("path")
    .datum(series)
    .attr("fill", "none")
    .attr("stroke", colorScale(country))
    .attr("stroke-width", 2)
    .attr("d", d3.line()
      .x(function (d) { return x(d.date); })
      .y(function (d) { return y(d.confirmed); }));

  // annotate the week with the biggest jump for this country
  let steep = series[0];
  for (let i = 0; i < series.length; i++) {
    if (series[i].new_cases > steep.new_cases) steep = series[i];
  }

  addAnnotation(g, x, y,
    { date: steep.date, value: steep.confirmed },
    "Largest weekly rise: " + fmtDate(steep.date),
    {
      dx: steep.date > parseDate("2021-06-01") ? -10 : 16,
      dy: -28,
      anchor: steep.date > parseDate("2021-06-01") ? "end" : "start",
    });

  g.selectAll(".hit")
    .data(series)
    .join("circle")
    .attr("cx", function (d) { return x(d.date); })
    .attr("cy", function (d) { return y(d.confirmed); })
    .attr("r", 5)
    .attr("fill", "transparent")
    .on("mousemove", function (event, d) {
      showTip(event,
        country + "<br>" + fmtDate(d.date) + "<br>" +
        fmtNum(d.confirmed) + " cumulative<br>+" + fmtNum(d.new_cases) + " that week");
    })
    .on("mouseleave", hideTip);
}

function renderScene() {
  clearChart();

  const scene = scenes[state.sceneIndex];
  document.getElementById("scene-label").innerHTML =
    "<b>Scene " + (state.sceneIndex + 1) + " of " + scenes.length + "</b>";
  d3.select("#scene-title").text(scene.title);
  d3.select("#scene-caption").text(scene.caption);

  document.getElementById("explore-controls").hidden = state.sceneIndex !== 3;

  if (state.sceneIndex === 0) drawTakeoff();
  else if (state.sceneIndex === 1) drawWaves();
  else if (state.sceneIndex === 2) drawLeaders();
  else drawExplore();

  d3.select("#btn-prev").property("disabled", state.sceneIndex === 0);
  d3.select("#btn-next").property("disabled", state.sceneIndex === scenes.length - 1);

  d3.selectAll(".dot").classed("active", function (_, i) {
    return i === state.sceneIndex;
  });
}

// triggers: UI actions that change parameters and re-render
function goTo(i) {
  state.sceneIndex = Math.max(0, Math.min(scenes.length - 1, i));
  renderScene();
}

function setupNav() {
  const dots = document.getElementById("dots");
  dots.innerHTML = "";
  for (let i = 0; i < scenes.length; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dot";
    b.title = "Scene " + (i + 1);
    b.addEventListener("click", function () { goTo(i); });
    dots.appendChild(b);
  }

  document.getElementById("btn-prev").addEventListener("click", function () {
    goTo(state.sceneIndex - 1);
  });
  document.getElementById("btn-next").addEventListener("click", function () {
    goTo(state.sceneIndex + 1);
  });

  const sel = document.getElementById("country-select");
  FOCUS_COUNTRIES.forEach(function (c) {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    sel.appendChild(opt);
  });
  sel.value = state.selectedCountry;
  sel.addEventListener("change", function (e) {
    state.selectedCountry = e.target.value;
    if (state.sceneIndex === 3) renderScene();
  });
}

function boot(raw) {
  state.data = raw.map(function (d) {
    return {
      country: d.country,
      date: parseDate(d.date),
      confirmed: +d.confirmed,
      new_cases: +d.new_cases,
    };
  });
  state.byCountry = d3.group(state.data, function (d) { return d.country; });
  setupNav();
  renderScene();
}

d3.csv("data/covid_story.csv")
  .then(boot)
  .catch(function (err) {
    d3.select("#scene-title").text("Could not load data/covid_story.csv");
    d3.select("#scene-caption").text(
      "Serve this folder with a local server or GitHub Pages (not file://)."
    );
    console.error(err);
  });
