(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const WMO = {0:["Clear","clear"],1:["Mostly clear","clear"],2:["Partly cloudy","cloud"],3:["Overcast","cloud"],45:["Fog","cloud"],48:["Fog","cloud"],51:["Light drizzle","rain"],53:["Drizzle","rain"],55:["Heavy drizzle","rain"],56:["Freezing drizzle","rain"],57:["Freezing drizzle","rain"],61:["Light rain","rain"],63:["Rain","rain"],65:["Heavy rain","rain"],66:["Freezing rain","rain"],67:["Freezing rain","rain"],71:["Light snow","snow"],73:["Snow","snow"],75:["Heavy snow","snow"],77:["Snow grains","snow"],80:["Rain showers","rain"],81:["Rain showers","rain"],82:["Violent showers","rain"],85:["Snow showers","snow"],86:["Snow showers","snow"],95:["Thunderstorm","storm"],96:["Thunderstorm, hail","storm"],99:["Thunderstorm, hail","storm"]};
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  let fahrenheit = read("unit", "c") === "f";
  let last = read("last", null);
  let timer;

  const t = (c) => Math.round(fahrenheit ? c * 9 / 5 + 32 : c) + "°";
  const say = (msg, err) => { const s = $("status"); s.textContent = msg; s.className = err ? "err" : ""; };
  const getJSON = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error("http " + r.status);
    return r.json();
  };

  async function byCity(name) {
    const d = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(name)}`);
    if (!d.results || !d.results.length) return null;
    const p = d.results[0];
    return { name: p.name, region: [p.admin1, p.country].filter(Boolean).join(", "), lat: p.latitude, lon: p.longitude };
  }

  async function show(place) {
    say("Loading weather…");
    try {
      const d = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&wind_speed_unit=ms&forecast_days=5&timezone=auto`);
      last = place; write("last", place);
      render(place, d);
      say("");
    } catch {
      say(navigator.onLine ? "Weather service is unavailable. Try again in a minute." : "You are offline. Reconnect to load weather.", true);
    }
  }

  function render(place, d) {
    const c = d.current, [label, sky] = WMO[c.weather_code] || ["Unknown", "cloud"];
    document.body.dataset.sky = sky + (c.is_day ? "-day" : "-night");
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--bg1").trim() || "#1b2b4a";
    $("place").textContent = place.region ? `${place.name}, ${place.region}` : place.name;
    $("temp").textContent = t(c.temperature_2m);
    $("cond").textContent = label;
    $("hum").textContent = c.relative_humidity_2m + "%";
    $("wind").textContent = c.wind_speed_10m.toFixed(1) + " m/s";
    $("feel").textContent = t(c.apparent_temperature);
    clearInterval(timer);
    const tick = () => { $("clock").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: d.timezone }).format(new Date()) + " local time"; };
    tick(); timer = setInterval(tick, 30000);
    const rows = d.daily.time.map((day, i) => {
      const li = document.createElement("li");
      const name = i === 0 ? "Today" : new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: d.timezone }).format(new Date(day + "T12:00"));
      const parts = [name, (WMO[d.daily.weather_code[i]] || ["Unknown"])[0], `${t(d.daily.temperature_2m_max[i])} / ${t(d.daily.temperature_2m_min[i])}`];
      parts.forEach((p) => { const s = document.createElement("span"); s.textContent = p; li.append(s); });
      return li;
    });
    $("days").replaceChildren(...rows);
    $("result").hidden = false;
    $("temp").dataset.c = c.temperature_2m;
    window.__wx = { place, d };
  }

  function remember(p) {
    const list = [p, ...read("recent", []).filter((x) => x.name !== p.name || x.region !== p.region)].slice(0, 4);
    write("recent", list); chips(list);
  }
  function chips(list) {
    $("recent").replaceChildren(...list.map((p) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.textContent = p.name; b.addEventListener("click", () => show(p));
      li.append(b); return li;
    }));
  }

  $("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("city").value.trim();
    if (!name) return say("Enter a city name.", true);
    say("Searching…");
    try {
      const p = await byCity(name);
      if (!p) return say(`No city found for "${name}". Check the spelling or try a larger nearby city.`, true);
      remember(p); await show(p);
      $("result").focus({ preventScroll: false });
    } catch {
      say(navigator.onLine ? "Search is unavailable. Try again in a minute." : "You are offline. Reconnect to search.", true);
    }
  });

  $("locate").addEventListener("click", () => {
    if (!navigator.geolocation) return say("This browser cannot share your location. Search by city instead.", true);
    say("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (g) => show({ name: "Your location", region: "", lat: g.coords.latitude, lon: g.coords.longitude }),
      () => say("Location access was blocked. Allow it in browser settings or search by city.", true),
      { timeout: 10000, maximumAge: 600000 });
  });

  $("unit").addEventListener("click", () => {
    fahrenheit = !fahrenheit; write("unit", fahrenheit ? "f" : "c");
    $("unit").textContent = fahrenheit ? "Show °C" : "Show °F";
    $("unit").setAttribute("aria-pressed", String(fahrenheit));
    if (window.__wx) render(window.__wx.place, window.__wx.d);
  });

  $("unit").textContent = fahrenheit ? "Show °C" : "Show °F";
  $("unit").setAttribute("aria-pressed", String(fahrenheit));
  chips(read("recent", []));
  if (last) show(last);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
