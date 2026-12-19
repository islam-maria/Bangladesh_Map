/* =====================================================================
 * Bangladesh Interactive Digital Map
 * Leaflet.js + OpenStreetMap tiles.
 * Data (window.BD_*) is loaded from js/bd-*.js:
 *   BD_DIVISIONS  – 8 division outlines (geoBoundaries ADM1)
 *   BD_DISTRICTS  – 64 district polygons + population/area/upazila data
 *   BD_UPAZILAS   – upazila points (geoBoundaries ADM3)
 *   BD_DIVISION_INFO – Bengali division names
 * ===================================================================== */
(function () {
  'use strict';

  var loader = document.getElementById('loader');
  function fatal(msg) {
    if (loader) { loader.classList.add('error'); loader.textContent = msg; }
  }

  if (typeof L === 'undefined') {
    fatal('Leaflet লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পেজটি আবার খুলুন।');
    return;
  }
  if (!window.BD_DISTRICTS || !window.BD_DIVISIONS || !window.BD_UPAZILAS || !window.BD_DIVISION_INFO) {
    fatal('মানচিত্রের ডেটা ফাইল (js/bd-*.js) পাওয়া যায়নি।');
    return;
  }

  /* ---------- constants ---------- */
  var DIV_COLORS = {
    Dhaka: '#1b7f79', Chattogram: '#e76f2a', Rajshahi: '#7b5ea7', Khulna: '#2f9e5a',
    Barishal: '#2b74b8', Sylhet: '#c2185b', Rangpur: '#c48b12', Mymensingh: '#6b8e23'
  };
  var INFO = window.BD_DIVISION_INFO;
  var DIV_ORDER = Object.keys(INFO);

  // Alternative spellings users may type (old English spellings)
  var ALIASES = {
    chittagong: 'chattogram', comilla: 'cumilla', bogra: 'bogura', jessore: 'jashore',
    barisal: 'barishal', maulvibazar: 'moulvibazar', netrakona: 'netrokona',
    nawabganj: 'chapainawabganj', brahamanbaria: 'brahmanbaria', rajshani: 'rajshahi'
  };

  // Important places (approximate coordinates)
  var PLACES = [
    { name: 'আহসান মঞ্জিল', desc: 'ঢাকার ঐতিহাসিক নওয়াব প্রাসাদ', district: 'Dhaka', lat: 23.7077, lng: 90.4065 },
    { name: 'লালবাগ কেল্লা', desc: 'মুঘল আমলের ঐতিহাসিক দুর্গ', district: 'Dhaka', lat: 23.7188, lng: 90.3881 },
    { name: 'শহীদ মিনার, ঢাকা', desc: 'ভাষা আন্দোলনের স্মৃতিস্তম্ভ', district: 'Dhaka', lat: 23.7332, lng: 90.3937 },
    { name: 'চট্টগ্রাম বন্দর', desc: 'বাংলাদেশের প্রধান সমুদ্রবন্দর', district: 'Chattogram', lat: 22.3020, lng: 91.8105 },
    { name: 'কক্সবাজার সমুদ্র সৈকত', desc: 'বিশ্বের দীর্ঘতম বালুকাময় সৈকতগুলোর একটি', district: "Cox's Bazar", lat: 21.4272, lng: 92.0058 },
    { name: 'সেন্ট মার্টিন দ্বীপ', desc: 'বাংলাদেশের একমাত্র প্রবাল দ্বীপ', district: "Cox's Bazar", lat: 20.6264, lng: 92.3236 },
    { name: 'কাপ্তাই হ্রদ', desc: 'বাংলাদেশের বৃহত্তম কৃত্রিম হ্রদ', district: 'Rangamati', lat: 22.5000, lng: 92.2000 },
    { name: 'কুয়াকাটা সমুদ্র সৈকত', desc: 'যেখানে সূর্যোদয় ও সূর্যাস্ত দুটোই দেখা যায়', district: 'Patuakhali', lat: 21.8167, lng: 90.1167 },
    { name: 'মংলা বন্দর', desc: 'সুন্দরবনের প্রবেশপথে অবস্থিত বন্দর', district: 'Bagerhat', lat: 22.4833, lng: 89.6000 },
    { name: 'ষাট গম্বুজ মসজিদ', desc: 'ইউনেস্কো বিশ্ব ঐতিহ্যবাহী মসজিদ', district: 'Bagerhat', lat: 22.6639, lng: 89.7872 },
    { name: 'পাহাড়পুর বৌদ্ধ বিহার', desc: 'ইউনেস্কো বিশ্ব ঐতিহ্যবাহী প্রত্নস্থল', district: 'Naogaon', lat: 25.0335, lng: 88.9808 },
    { name: 'মহাস্থানগড়', desc: 'বাংলাদেশের প্রাচীনতম প্রত্নস্থলগুলোর একটি', district: 'Bogura', lat: 24.9500, lng: 89.3700 },
    { name: 'কান্তজিউ মন্দির', desc: 'টেরাকোটা অলংকরণে সমৃদ্ধ মন্দির', district: 'Dinajpur', lat: 25.7347, lng: 88.8419 },
    { name: 'শ্রীমঙ্গল চা-বাগান', desc: 'বাংলাদেশের চা-রাজধানী হিসেবে পরিচিত', district: 'Moulvibazar', lat: 24.3069, lng: 91.7289 },
    { name: 'জাফলং', desc: 'পাহাড়ি ঝরনা ও পাথর কুড়ানোর জন্য বিখ্যাত', district: 'Sylhet', lat: 25.1690, lng: 92.0250 },
    { name: 'শাহজালাল (রহ.) দরগাহ', desc: 'সিলেটের ঐতিহাসিক সুফি দরগাহ', district: 'Sylhet', lat: 24.8949, lng: 91.8687 },
    { name: 'টাঙ্গুয়ার হাওর', desc: 'বাংলাদেশের অন্যতম প্রধান মিঠা পানির জলাভূমি', district: 'Sunamganj', lat: 25.1300, lng: 91.1300 }
  ];

  // Drop places that are already listed as tourism spots (avoid duplicate markers)
  PLACES = PLACES.filter(function (p) {
    if (p.name === 'কাপ্তাই হ্রদ') return false;
    return !(window.BD_TOURISM || []).some(function (t) {
      return Math.abs(t.lat - p.lat) < 0.08 && Math.abs(t.lng - p.lng) < 0.08;
    });
  });

  /* ---------- helpers ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var fmt = function (n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return Number(n).toLocaleString('bn-BD');
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var divColor = function (d) { return DIV_COLORS[d] || '#006a4e'; };
  var byName = function (a, b) { return a.name.localeCompare(b.name); };
  var isMobile = function () { return window.matchMedia('(max-width: 820px)').matches; };

  var districts = window.BD_DISTRICTS.features;
  var distById = {}, distByName = {};
  districts.forEach(function (f) {
    distById[f.properties.id] = f;
    distByName[f.properties.name] = f;
  });
  var upazilas = window.BD_UPAZILAS;
  var upByDist = {};
  upazilas.forEach(function (u) { (upByDist[u.district] = upByDist[u.district] || []).push(u); });
  Object.keys(upByDist).forEach(function (k) { upByDist[k].sort(byName); });

  var state = { district: null, division: null };
  var distLayers = {}, divLayers = {}, placeMarkers = [];

  /* ---------- map ---------- */
  var map = L.map('map', {
    zoomControl: false,
    minZoom: 6,
    maxZoom: 14,
    maxBounds: [[19.0, 85.5], [27.8, 94.2]],
    maxBoundsViscosity: 0.9,
    attributionControl: true
  }).setView([23.685, 90.356], 7);

  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

  // Tiles: Esri World Street Map (no API key needed).
  // openstreetmap.org's volunteer tile servers block embedded/sandboxed pages (HTTP 403),
  // and CARTO now requires an API key, so this uses Esri's public tile service.
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, FAO, NOAA, USGS, &copy; OpenStreetMap contributors'
  }).addTo(map);

  map.createPane('divPane').style.zIndex = 450;
  map.createPane('placePane').style.zIndex = 650;

  /* ---------- styles ---------- */
  function baseStyle(div) {
    return { fillColor: divColor(div), fillOpacity: 0.26, color: '#ffffff', weight: 1.1, opacity: 0.95 };
  }
  function selectedStyle(div) {
    return { fillColor: divColor(div), fillOpacity: 0.62, color: '#0b2b22', weight: 2.4, opacity: 1 };
  }
  function refreshDistrictStyles() {
    districts.forEach(function (f) {
      var p = f.properties, layer = distLayers[p.id];
      if (!layer) return;
      layer.setStyle(state.district === p.id ? selectedStyle(p.division) : baseStyle(p.division));
    });
  }
  function refreshDivisionStyles() {
    Object.keys(divLayers).forEach(function (n) {
      var on = state.division === n;
      divLayers[n].setStyle({
        color: on ? '#0b2b22' : divColor(n),
        weight: on ? 4 : 2.6,
        opacity: 0.95,
        fillColor: divColor(n),
        fillOpacity: on ? 0.12 : 0
      });
    });
  }

  /* ---------- layers ---------- */
  // Districts (polygons, interactive)
  var districtLayer = L.geoJSON(window.BD_DISTRICTS, {
    style: function (f) { return baseStyle(f.properties.division); },
    onEachFeature: function (f, layer) {
      var p = f.properties;
      distLayers[p.id] = layer;
      layer.bindTooltip(
        '<b>' + esc(p.name) + '</b> জেলা<br>' + esc(INFO[p.division].bn) + ' বিভাগ',
        { sticky: true, className: 'bd-tip' }
      );
      layer.on({
        mouseover: function () {
          if (state.district !== p.id) layer.setStyle({ fillOpacity: 0.5, weight: 2 });
        },
        mouseout: function () {
          if (state.district !== p.id) layer.setStyle(baseStyle(p.division));
        },
        click: function () { selectDistrict(p.id); }
      });
    }
  }).addTo(map);

  // Division outlines (on top of district fills)
  var divisionLayer = L.geoJSON(window.BD_DIVISIONS, {
    pane: 'divPane',
    style: function (f) {
      return { color: divColor(f.properties.name), weight: 2.6, opacity: 0.95, fillOpacity: 0 };
    },
    onEachFeature: function (f, layer) {
      var n = f.properties.name;
      divLayers[n] = layer;
      layer.bindTooltip(esc(INFO[n].bn) + ' বিভাগ (' + esc(n) + ')', { sticky: true, className: 'bd-tip' });
      layer.on('click', function () { selectDivision(n); });
    }
  }).addTo(map);

  // Mask: hide everything outside Bangladesh (neighbouring countries, sea).
  // One polygon = big outer rectangle + every division ring, filled with
  // evenodd rule: the inside of Bangladesh counts twice (hole), the rest is filled.
  map.createPane('maskPane').style.zIndex = 380;
  var maskRings = [[[10, 80], [10, 105], [35, 105], [35, 80]]];
  window.BD_DIVISIONS.features.forEach(function (f) {
    var polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    polys.forEach(function (poly) {
      poly.forEach(function (ring) {
        maskRings.push(ring.map(function (c) { return [c[1], c[0]]; }));
      });
    });
  });
  L.polygon(maskRings, {
    pane: 'maskPane',
    stroke: false,
    fillColor: '#eef3f1',
    fillOpacity: 1,
    fillRule: 'evenodd',
    interactive: false
  }).addTo(map);

  // District markers (one per district)
  var distMarkerLayer = L.layerGroup();
  districts.forEach(function (f) {
    var p = f.properties;
    var m = L.marker([p.lat, p.lng], {
      title: p.name,
      keyboard: true,
      riseOnHover: true,
      icon: L.divIcon({
        className: 'dist-marker',
        html: '<span style="--c:' + divColor(p.division) + '"></span>',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      })
    });
    m.bindTooltip(esc(p.name) + ' জেলা', { direction: 'top', offset: [0, -8] });
    m.on('click', function () { selectDistrict(p.id); });
    m.addTo(distMarkerLayer);
  });

  // Upazila points (optional layer)
  var upzLayer = L.layerGroup();
  upazilas.forEach(function (u) {
    var div = distByName[u.district] ? distByName[u.district].properties.division : 'Dhaka';
    var m = L.circleMarker([u.lat, u.lng], {
      radius: 3.5, color: '#ffffff', weight: 1, fillColor: divColor(div), fillOpacity: 0.95
    });
    m.bindTooltip(esc(u.name) + ' (' + esc(u.district) + ')');
    m.on('click', function () {
      L.popup().setLatLng([u.lat, u.lng]).setContent(
        '<strong>' + esc(u.name) + '</strong> উপজেলা<br>' +
        '<span class="pp-muted">জেলা: ' + esc(u.district) + '</span>'
      ).openOn(map);
    });
    m.addTo(upzLayer);
  });

  // Important places
  var placeLayer = L.layerGroup();
  PLACES.forEach(function (pl) {
    var m = L.marker([pl.lat, pl.lng], {
      pane: 'placePane',
      title: pl.name,
      icon: L.divIcon({ className: 'place-marker', html: '<span>★</span>', iconSize: [26, 26], iconAnchor: [13, 13] })
    });
    m.bindTooltip(esc(pl.name));
    m.bindPopup(
      '<strong>' + esc(pl.name) + '</strong><br>' + esc(pl.desc) +
      '<br><span class="pp-muted">জেলা: ' + esc(pl.district) + ' · স্থানটির অবস্থান আনুমানিক</span>'
    );
    m.addTo(placeLayer);
    placeMarkers.push(m);
  });

  // Initial layer state
  map.addLayer(distMarkerLayer);
  map.addLayer(placeLayer);

  /* ---------- fit & loader ---------- */
  var fullBounds = districtLayer.getBounds();
  map.fitBounds(fullBounds, { padding: [20, 20] });
  if (loader) loader.classList.add('hide');

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }

  /* ---------- panel ---------- */
  var panel = $('#panel'), panelBody = $('#panelBody');
  function showPanel(html) {
    panelBody.innerHTML = html;
    panel.hidden = false;
    panelBody.scrollTop = 0;
  }
  function closePanel() {
    panel.hidden = true;
    state.district = null;
    refreshDistrictStyles();
  }
  $('#panelClose').addEventListener('click', function () {
    closePanel();
    state.division = null;
    refreshDivisionStyles();
    renderDivisionList();
  });

  function renderDistrictPanel(p) {
    var div = INFO[p.division];
    var density = p.area ? Math.round(p.population / p.area) : null;
    var ups = upByDist[p.name] || [];
    var places = PLACES.filter(function (x) { return x.district === p.name; });

    var placesHtml = places.length ? (
      '<h4>গুরুত্বপূর্ণ স্থান</h4><ul class="place-list">' +
      places.map(function (pl) {
        var idx = PLACES.indexOf(pl);
        return '<li><button type="button" data-place="' + idx + '">★ ' + esc(pl.name) +
          '<small>' + esc(pl.desc) + '</small></button></li>';
      }).join('') + '</ul>'
    ) : '';

    var chips = ups.map(function (u) {
      return '<button type="button" class="chip" data-upz="' + esc(u.name) + '" data-dist="' + esc(p.name) + '">' + esc(u.name) + '</button>';
    }).join('');

    showPanel(
      '<span class="badge" style="background:' + divColor(p.division) + '">' + esc(div.bn) + ' বিভাগ</span>' +
      '<h3 class="panel-title">' + esc(p.name) + ' জেলা</h3>' +
      '<p class="panel-sub">Division: ' + esc(p.division) + (p.est ? ' · প্রতিষ্ঠা (উৎস অনুযায়ী): ' + fmt(p.est) : '') + '</p>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + fmt(p.area) + ' বর্গ কিমি</b><span>আয়তন</span></div>' +
        '<div class="stat"><b>' + fmt(p.population) + '</b><span>জনসংখ্যা (২০২২ আদমশুমারি)</span></div>' +
        '<div class="stat"><b>' + fmt(density) + '</b><span>জনঘনত্ব (প্রতি বর্গ কিমি)</span></div>' +
        '<div class="stat"><b>' + fmt(p.upazilas) + '</b><span>উপজেলা সংখ্যা</span></div>' +
        '<div class="stat"><b>' + fmt(p.seats) + '</b><span>সংসদীয় আসন</span></div>' +
        '<div class="stat"><b>' + fmt(p.lat.toFixed(3)) + ', ' + fmt(p.lng.toFixed(3)) + '</b><span>কেন্দ্রবিন্দু (অক্ষাংশ, দ্রাঘিমা)</span></div>' +
      '</div>' +
      placesHtml +
      '<h4>উপজেলাসমূহ (' + fmt(ups.length) + ')</h4>' +
      (ups.length
        ? '<input type="search" class="panel-filter" id="upzFilter" placeholder="উপজেলা খুঁজুন…" aria-label="উপজেলা খুঁজুন">' +
          '<div class="chips" id="upzChips">' + chips + '</div>'
        : '<p class="panel-sub">এই জেলার উপজেলা তথ্য পাওয়া যায়নি।</p>') +
      '<div class="btn-row">' +
        '<button type="button" class="btn-primary" data-act="zoom-district" data-dist="' + esc(p.id) + '">ম্যাপে জুম করুন</button>' +
        '<button type="button" class="btn-outline" data-act="division" data-div="' + esc(p.division) + '">বিভাগের সব জেলা</button>' +
        '<a class="btn-outline" target="_blank" rel="noopener" href="https://en.wikipedia.org/w/index.php?search=' +
          encodeURIComponent(p.name + ' District Bangladesh') + '">উইকিপিডিয়ায় দেখুন</a>' +
      '</div>'
    );
  }

  function renderDivisionPanel(name) {
    var ds = districts.filter(function (f) { return f.properties.division === name; })
      .sort(function (a, b) { return a.properties.name.localeCompare(b.properties.name); });
    var sum = function (k) { return ds.reduce(function (s, f) { return s + (f.properties[k] || 0); }, 0); };
    var rows = ds.map(function (f) {
      var p = f.properties;
      return '<tr data-dist="' + esc(p.id) + '"><td>' + esc(p.name) + '</td>' +
        '<td class="num">' + fmt(p.population) + '</td><td class="num">' + fmt(p.upazilas) + '</td></tr>';
    }).join('');

    showPanel(
      '<span class="badge" style="background:' + divColor(name) + '">' + esc(INFO[name].bn) + ' বিভাগ</span>' +
      '<h3 class="panel-title">' + esc(INFO[name].bn) + ' বিভাগ</h3>' +
      '<p class="panel-sub">' + esc(name) + ' Division · ' + fmt(ds.length) + ' টি জেলা</p>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + fmt(ds.length) + '</b><span>জেলা সংখ্যা</span></div>' +
        '<div class="stat"><b>' + fmt(sum('upazilas')) + '</b><span>মোট উপজেলা</span></div>' +
        '<div class="stat"><b>' + fmt(sum('area')) + ' বর্গ কিমি</b><span>মোট আয়তন</span></div>' +
        '<div class="stat"><b>' + fmt(sum('population')) + '</b><span>মোট জনসংখ্যা (২০২২)</span></div>' +
        '<div class="stat"><b>' + fmt(sum('seats')) + '</b><span>সংসদীয় আসন</span></div>' +
      '</div>' +
      '<h4>জেলাসমূহের তালিকা</h4>' +
      '<p class="panel-sub" style="margin-top:-4px">সারিতে ক্লিক করলে জেলার তথ্য দেখাবে</p>' +
      '<table class="list-table"><thead><tr><th style="text-align:left">জেলা</th><th class="num">জনসংখ্যা</th><th class="num">উপজেলা</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="btn-row"><button type="button" class="btn-outline" data-act="fit-division" data-div="' + esc(name) + '">বিভাগ দেখুন</button></div>'
    );
  }

  // Delegated click handling for everything rendered inside the panel
  panelBody.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-place]'))) {
      var pl = PLACES[Number(el.getAttribute('data-place'))];
      map.setView([pl.lat, pl.lng], 11);
      placeMarkers[Number(el.getAttribute('data-place'))].openPopup();
      return;
    }
    if ((el = e.target.closest('[data-upz]'))) {
      var name = el.getAttribute('data-upz');
      var u = upazilas.filter(function (x) { return x.name === name && x.district === el.getAttribute('data-dist'); })[0];
      if (u) focusPoint(u.lat, u.lng, 11, '<strong>' + esc(u.name) + '</strong> উপজেলা<br><span class="pp-muted">জেলা: ' + esc(u.district) + '</span>');
      return;
    }
    if ((el = e.target.closest('[data-act]'))) {
      var act = el.getAttribute('data-act');
      if (act === 'division') selectDivision(el.getAttribute('data-div'), true);
      if (act === 'zoom-district') map.fitBounds(distLayers[el.getAttribute('data-dist')].getBounds(), { padding: [60, 60], maxZoom: 10 });
      if (act === 'fit-division') map.fitBounds(divLayers[el.getAttribute('data-div')].getBounds(), { padding: [30, 30] });
      return;
    }
    if ((el = e.target.closest('tr[data-dist]'))) {
      selectDistrict(el.getAttribute('data-dist'));
    }
  });

  panelBody.addEventListener('input', function (e) {
    if (e.target.id !== 'upzFilter') return;
    var q = e.target.value.trim().toLowerCase();
    panelBody.querySelectorAll('#upzChips .chip').forEach(function (c) {
      c.style.display = c.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none';
    });
  });

  /* ---------- selection ---------- */
  function isMobileClose() { if (isMobile()) closeSidebar(); }

  // zoom=true only when asked (search results, "ম্যাপে জুম করুন" button).
  // A plain click selects and shows the info panel without moving the map.
  function selectDistrict(id, zoom) {
    var f = distById[id];
    if (!f) return;
    state.district = id;
    state.division = f.properties.division;
    refreshDistrictStyles();
    refreshDivisionStyles();
    renderDivisionList();
    if (zoom) map.fitBounds(distLayers[id].getBounds(), { padding: isMobile() ? [20, 20] : [60, 60], maxZoom: 10 });
    renderDistrictPanel(f.properties);
    isMobileClose();
  }

  function selectDivision(name, zoom) {
    if (!divLayers[name]) return;
    state.division = name;
    state.district = null;
    refreshDistrictStyles();
    refreshDivisionStyles();
    renderDivisionList();
    if (zoom) map.fitBounds(divLayers[name].getBounds(), { padding: isMobile() ? [20, 20] : [40, 40] });
    renderDivisionPanel(name);
    isMobileClose();
  }

  function focusPoint(lat, lng, zoom, html) {
    map.setView([lat, lng], zoom);
    L.popup().setLatLng([lat, lng]).setContent(html).openOn(map);
  }

  function resetView() {
    state.district = null;
    state.division = null;
    refreshDistrictStyles();
    refreshDivisionStyles();
    renderDivisionList();
    map.fitBounds(fullBounds, { padding: [20, 20] });
    panel.hidden = true;
  }

  /* ---------- sidebar: division list ---------- */
  var divList = $('#divisionList');
  function renderDivisionList() {
    divList.innerHTML = DIV_ORDER.map(function (n) {
      var ds = districts.filter(function (f) { return f.properties.division === n; })
        .sort(function (a, b) { return a.properties.name.localeCompare(b.properties.name); });
      var active = state.division === n;
      var sub = active
        ? '<ul class="dist-sub">' + ds.map(function (f) {
            var on = state.district === f.properties.id ? ' style="color:var(--primary);font-weight:600"' : '';
            return '<li><button type="button" class="sub-btn" data-dist="' + esc(f.properties.id) + '"' + on + '>' +
              esc(f.properties.name) + '</button></li>';
          }).join('') + '</ul>'
        : '';
      return '<li>' +
        '<button type="button" class="div-btn' + (active ? ' active' : '') + '" data-div="' + esc(n) + '" aria-expanded="' + active + '">' +
          '<span class="dot" style="background:' + divColor(n) + '"></span>' +
          '<span><b>' + esc(INFO[n].bn) + '</b> <small>' + esc(n) + '</small></span>' +
          '<span class="count">' + fmt(ds.length) + ' জেলা</span>' +
        '</button>' + sub + '</li>';
    }).join('');
  }
  divList.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-div]'))) {
      var n = b.getAttribute('data-div');
      if (state.division === n && !state.district) { resetView(); } else { selectDivision(n); }
    } else if ((b = e.target.closest('[data-dist]'))) {
      selectDistrict(b.getAttribute('data-dist'));
    }
  });
  renderDivisionList();

  /* ---------- search ---------- */
  var searchInput = $('#search'), resultsEl = $('#searchResults');
  var index = [];
  DIV_ORDER.forEach(function (n) {
    index.push({
      type: 'বিভাগ', label: INFO[n].bn + ' বিভাগ', sub: n + ' Division',
      text: (n + ' ' + INFO[n].bn).toLowerCase(), order: 0,
      action: function () { selectDivision(n, true); }
    });
  });
  districts.forEach(function (f) {
    var p = f.properties;
    var aliasText = Object.keys(ALIASES).filter(function (a) { return ALIASES[a] === p.name.toLowerCase().replace(/[^a-z]/g, ''); }).join(' ');
    index.push({
      type: 'জেলা', label: p.name, sub: INFO[p.division].bn + ' বিভাগ',
      text: (p.name + ' ' + aliasText).toLowerCase(), order: 1,
      action: function () { selectDistrict(p.id, true); }
    });
  });
  upazilas.forEach(function (u) {
    index.push({
      type: 'উপজেলা', label: u.name, sub: u.district + ' জেলা',
      text: (u.name + ' ' + u.district).toLowerCase(), order: 2,
      action: function () {
        focusPoint(u.lat, u.lng, 11, '<strong>' + esc(u.name) + '</strong> উপজেলা<br><span class="pp-muted">জেলা: ' + esc(u.district) + '</span>');
        isMobileClose();
      }
    });
  });
  PLACES.forEach(function (pl, i) {
    index.push({
      type: 'স্থান', label: pl.name, sub: pl.district + ' জেলা',
      text: (pl.name + ' ' + pl.district + ' ' + pl.desc).toLowerCase(), order: 3,
      action: function () {
        map.setView([pl.lat, pl.lng], 11);
        placeMarkers[i].openPopup();
        isMobileClose();
      }
    });
  });

  var activeIdx = -1, currentResults = [];
  function normalize(s) { return s.toLowerCase().trim().replace(/\s+/g, ' '); }
  function runSearch() {
    var q = normalize(searchInput.value);
    if (!q) { hideResults(); return; }
    var terms = q.split(' ');
    var matches = index.filter(function (it) {
      return terms.every(function (t) { return it.text.indexOf(t) > -1; });
    });
    matches.sort(function (a, b) {
      var sa = a.label.toLowerCase().indexOf(q) === 0 ? 0 : 1;
      var sb = b.label.toLowerCase().indexOf(q) === 0 ? 0 : 1;
      return sa - sb || a.order - b.order;
    });
    currentResults = matches.slice(0, 30);
    activeIdx = currentResults.length ? 0 : -1;
    renderResults(q);
  }
  function renderResults(q) {
    if (!currentResults.length) {
      resultsEl.innerHTML = '<li class="empty">"' + esc(q) + '" — কিছু পাওয়া যায়নি</li>';
    } else {
      resultsEl.innerHTML = currentResults.map(function (it, i) {
        return '<li role="option" id="sr' + i + '" data-i="' + i + '" class="' + (i === activeIdx ? 'active' : '') + '" aria-selected="' + (i === activeIdx) + '">' +
          '<div><b>' + esc(it.label) + '</b><small>' + esc(it.sub) + '</small></div>' +
          '<span class="tag">' + esc(it.type) + '</span></li>';
      }).join('');
    }
    resultsEl.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
  }
  function hideResults() {
    resultsEl.hidden = true;
    resultsEl.innerHTML = '';
    searchInput.setAttribute('aria-expanded', 'false');
    activeIdx = -1;
    currentResults = [];
  }
  function chooseResult(i) {
    var it = currentResults[i];
    if (!it) return;
    hideResults();
    searchInput.value = '';
    it.action();
    searchInput.blur();
  }
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('focus', function () { if (searchInput.value) runSearch(); });
  searchInput.addEventListener('keydown', function (e) {
    if (resultsEl.hidden && e.key !== 'Enter') return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!currentResults.length) return;
      var step = e.key === 'ArrowDown' ? 1 : -1;
      activeIdx = (activeIdx + step + currentResults.length) % currentResults.length;
      renderResults(normalize(searchInput.value));
      var el = $('#sr' + activeIdx);
      if (el) el.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0) chooseResult(activeIdx);
    } else if (e.key === 'Escape') {
      hideResults();
      searchInput.value = '';
    }
  });
  resultsEl.addEventListener('mousedown', function (e) {
    var li = e.target.closest('li[data-i]');
    if (li) { e.preventDefault(); chooseResult(Number(li.getAttribute('data-i'))); }
  });
  searchInput.addEventListener('blur', function () { setTimeout(hideResults, 150); });

  /* ---------- layer toggles ---------- */
  function bindToggle(id, layer) {
    var cb = document.getElementById(id);
    cb.addEventListener('change', function () {
      if (cb.checked) map.addLayer(layer); else map.removeLayer(layer);
    });
    if (cb.checked) map.addLayer(layer); else map.removeLayer(layer);
  }
  bindToggle('lyrDivisions', divisionLayer);
  bindToggle('lyrDistricts', districtLayer);
  bindToggle('lyrDistMarkers', distMarkerLayer);
  bindToggle('lyrUpz', upzLayer);
  bindToggle('lyrPlaces', placeLayer);

  /* ---------- tools ---------- */
  $('#resetBtn').addEventListener('click', function () { resetView(); isMobileClose(); });

  /* ---------- live location (continuous tracking) ---------- */
  var locateBtn = $('#locateBtn');
  var liveWatchId = null, liveMarker = null, liveCircle = null, liveFirstFix = true;

  function setLocateBtn(on) {
    locateBtn.textContent = on ? '⏹ লাইভ লোকেশন বন্ধ' : '📍 লাইভ লোকেশন';
    locateBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    locateBtn.classList.toggle('active', on);
  }
  function stopLive() {
    if (liveWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(liveWatchId);
    liveWatchId = null;
    if (liveMarker) { map.removeLayer(liveMarker); liveMarker = null; }
    if (liveCircle) { map.removeLayer(liveCircle); liveCircle = null; }
    setLocateBtn(false);
  }
  function onLivePosition(pos) {
    var ll = [pos.coords.latitude, pos.coords.longitude];
    var acc = Math.max(pos.coords.accuracy || 0, 5);
    if (!liveMarker) {
      liveMarker = L.circleMarker(ll, { radius: 8, color: '#ffffff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1, pane: 'placePane' })
        .bindTooltip('আপনি এখানে আছেন').addTo(map);
      liveCircle = L.circle(ll, { radius: acc, color: '#1a73e8', weight: 1, fillColor: '#1a73e8', fillOpacity: 0.12, interactive: false }).addTo(map);
    } else {
      liveMarker.setLatLng(ll);
      liveCircle.setLatLng(ll).setRadius(acc);
    }
    if (liveFirstFix) {
      liveFirstFix = false;
      map.setView(ll, 13);
      var inside = ll[0] > 20.5 && ll[0] < 26.7 && ll[1] > 88 && ll[1] < 92.7;
      toast(inside ? 'লাইভ লোকেশন চালু হয়েছে' : 'আপনি বাংলাদেশের বাইরে আছেন; লাইভ লোকেশন চালু হয়েছে');
    } else if (!map.getBounds().contains(ll)) {
      map.panTo(ll);
    }
  }
  function onLiveError(err) {
    toast(err && err.code === 1 ? 'লোকেশন অনুমতি দেওয়া হয়নি' : 'লোকেশন পাওয়া যায়নি');
    stopLive();
  }

  locateBtn.addEventListener('click', function () {
    if (liveWatchId !== null) { stopLive(); toast('লাইভ লোকেশন বন্ধ করা হয়েছে'); return; }
    if (!navigator.geolocation) { toast('এই ব্রাউজারে লোকেশন সুবিধা নেই'); return; }
    liveFirstFix = true;
    toast('আপনার অবস্থান খোঁজা হচ্ছে…');
    liveWatchId = navigator.geolocation.watchPosition(onLivePosition, onLiveError, {
      enableHighAccuracy: true, maximumAge: 5000, timeout: 20000
    });
    setLocateBtn(true);
  });

  $('#fullBtn').addEventListener('click', function () {
    var el = document.getElementById('app');
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen().catch(function () { toast('পূর্ণ পর্দা সমর্থিত নয়'); });
      else toast('পূর্ণ পর্দা সমর্থিত নয়');
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
    setTimeout(function () { map.invalidateSize(); }, 300);
  });
  document.addEventListener('fullscreenchange', function () { map.invalidateSize(); });

  /* ---------- mobile sidebar ---------- */
  var sidebar = $('#sidebar'), menuBtn = $('#menuBtn');
  function openSidebar() { sidebar.classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true'); }
  function closeSidebar() { sidebar.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () {
    if (sidebar.classList.contains('open')) closeSidebar(); else openSidebar();
  });
  $('#closeSidebar').addEventListener('click', closeSidebar);

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (sidebar.classList.contains('open')) { closeSidebar(); return; }
      if (!panel.hidden) { $('#panelClose').click(); }
    }
    if (e.key === '/' && document.activeElement !== searchInput && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  /* ===================== v2 features ===================== */

  /* ---------- rivers (OpenStreetMap geometry) ---------- */
  map.createPane('riverPane').style.zIndex = 430;
  var riverLayer = L.geoJSON(window.BD_RIVERS || { type: 'FeatureCollection', features: [] }, {
    pane: 'riverPane',
    style: { color: '#2b7bd6', weight: 3.2, opacity: 0.85, lineCap: 'round' },
    onEachFeature: function (f, layer) {
      var p = f.properties;
      layer.bindTooltip('<b>' + esc(p.name) + '</b> নদী', { sticky: true, className: 'bd-tip' });
      layer.bindPopup(
        '<strong>' + esc(p.name) + ' নদী</strong><br>' +
        '<span class="pp-muted">OpenStreetMap-এ ' + fmt(p.segments) + ' টি অংশ পাওয়া গেছে। ' +
        'সব প্রধান নদী এখানে নেই; যেগুলো OSM থেকে পাওয়া গেছে শুধু সেগুলো দেখানো হচ্ছে।</span>'
      );
      layer.on('mouseover', function () { layer.setStyle({ weight: 5 }); });
      layer.on('mouseout', function () { layer.setStyle({ weight: 3.2 }); });
    }
  });
  bindToggle('lyrRivers', riverLayer);

  /* ---------- tourism ---------- */
  var CAT_LABEL = { Beach: 'সৈকত', Hill: 'পাহাড়', Nature: 'প্রকৃতি', Historical: 'ঐতিহাসিক' };
  var CAT_COLOR = { Beach: '#0ea5b7', Hill: '#6a8d2a', Nature: '#2f9e5a', Historical: '#b5651d' };
  var tourLayer = L.layerGroup();
  var tourMarkers = [];
  var TOUR = window.BD_TOURISM || [];
  TOUR.forEach(function (t, i) {
    var m = L.marker([t.lat, t.lng], {
      pane: 'placePane',
      title: t.name,
      icon: L.divIcon({
        className: 'tour-marker',
        html: '<span style="--c:' + CAT_COLOR[t.category] + '">◆</span>',
        iconSize: [24, 24], iconAnchor: [12, 12]
      })
    });
    m.bindTooltip(esc(t.name));
    m.on('click', function () { showTourPopup(i); });
    tourMarkers.push(m);
  });
  function showTourPopup(i) {
    var t = TOUR[i];
    var gmaps = 'https://www.google.com/maps/dir/?api=1&destination=' + t.lat + ',' + t.lng;
    L.popup({ maxWidth: 280 }).setLatLng([t.lat, t.lng]).setContent(
      '<strong>' + esc(t.name) + '</strong><br>' +
      '<span class="pp-muted">ধরন: ' + esc(CAT_LABEL[t.category]) + ' · জেলা: ' + esc(t.district) + '</span><br>' +
      '<span class="pp-muted">স্থানাঙ্ক: ' + t.lat.toFixed(5) + ', ' + t.lng.toFixed(5) + '</span><br>' +
      '<span class="pp-muted">উৎস: ' + esc(t.source) + '</span><br>' +
      '<a href="' + gmaps + '" target="_blank" rel="noopener" class="btn-primary" style="display:inline-block;margin-top:6px;color:#fff">Google Maps-এ রুট</a>'
    ).openOn(map);
  }
  var tourFilter = 'all';
  function renderTourList() {
    var list = document.getElementById('tourList');
    var items = TOUR.map(function (t, i) { return { t: t, i: i }; })
      .filter(function (x) { return tourFilter === 'all' || x.t.category === tourFilter; });
    list.innerHTML = items.map(function (x) {
      return '<li><button type="button" data-tour="' + x.i + '"><span style="color:' + CAT_COLOR[x.t.category] + '">◆</span> ' +
        esc(x.t.name) + '<small>' + esc(x.t.district) + ' · ' + esc(CAT_LABEL[x.t.category]) + '</small></button></li>';
    }).join('') || '<li class="hint">এই ধরনের পর্যটনকেন্দ্র নেই</li>';
    tourMarkers.forEach(function (m, idx) {
      var visible = tourFilter === 'all' || TOUR[idx].category === tourFilter;
      if (visible) { if (!tourLayer.hasLayer(m)) tourLayer.addLayer(m); }
      else tourLayer.removeLayer(m);
    });
  }
  document.getElementById('tourFilter').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    tourFilter = b.getAttribute('data-cat');
    document.querySelectorAll('#tourFilter .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
    renderTourList();
  });
  document.getElementById('tourList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tour]');
    if (!b) return;
    var i = Number(b.getAttribute('data-tour'));
    map.setView([TOUR[i].lat, TOUR[i].lng], 11);
    showTourPopup(i);
    isMobileClose();
  });
  tourLayer.addTo(map);
  renderTourList();
  bindToggle('lyrTourism', tourLayer);
  // tourLayer is toggled as a whole; keep filter logic in sync when turned back on
  document.getElementById('lyrTourism').addEventListener('change', function () {
    if (this.checked) renderTourList();
  });

  // Tourism places also go into the search index
  TOUR.forEach(function (t, i) {
    index.push({
      type: 'পর্যটন', label: t.name, sub: t.district + ' জেলা · ' + CAT_LABEL[t.category],
      text: (t.name + ' ' + t.district + ' ' + CAT_LABEL[t.category]).toLowerCase(), order: 3,
      action: function () { map.setView([t.lat, t.lng], 11); showTourPopup(i); isMobileClose(); }
    });
  });

  /* ---------- legend ---------- */
  var legendEl = document.getElementById('legend');
  legendEl.innerHTML =
    DIV_ORDER.map(function (n) {
      return '<div class="legend-row"><span class="legend-swatch" style="background:' + divColor(n) + '"></span>' + esc(INFO[n].bn) + ' বিভাগ</div>';
    }).join('') +
    '<div class="legend-row"><span class="legend-line" style="background:#2b7bd6"></span>প্রধান নদী</div>' +
    '<div class="legend-row"><span class="legend-star">★</span>গুরুত্বপূর্ণ স্থান</div>' +
    '<div class="legend-row"><span style="color:#2f9e5a;font-weight:700">◆</span>পর্যটনকেন্দ্র</div>';

  /* ---------- route finder (OSRM, driving) ---------- */
  var routeFrom = document.getElementById('routeFrom'), routeTo = document.getElementById('routeTo');
  var routeInfo = document.getElementById('routeInfo');
  var routeLayer = L.layerGroup().addTo(map);
  var distSorted = districts.slice().sort(function (a, b) { return a.properties.name.localeCompare(b.properties.name); });
  var optHtml = distSorted.map(function (f) {
    return '<option value="' + esc(f.properties.id) + '">' + esc(f.properties.name) + '</option>';
  }).join('');
  routeFrom.innerHTML = optHtml;
  routeTo.innerHTML = optHtml;
  routeFrom.value = 'barishal';
  routeTo.value = 'dhaka';

  function fmtKm(m) { return m >= 1000 ? (m / 1000).toFixed(1) + ' কিমি' : Math.round(m) + ' মিটার'; }
  function fmtDur(s) {
    var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    return h ? h + ' ঘণ্টা ' + m + ' মিনিট' : m + ' মিনিট';
  }

  document.getElementById('routeBtn').addEventListener('click', function () {
    var a = distById[routeFrom.value], b = distById[routeTo.value];
    if (!a || !b) return;
    if (a === b) { routeInfo.textContent = 'শুরু ও গন্তব্য একই জেলা।'; return; }
    routeInfo.textContent = 'রুট খোঁজা হচ্ছে…';
    var url = 'https://router.project-osrm.org/route/v1/driving/' +
      a.properties.lng + ',' + a.properties.lat + ';' + b.properties.lng + ',' + b.properties.lat +
      '?overview=full&geometries=geojson';
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j.routes || !j.routes.length) throw new Error('রুট পাওয়া যায়নি');
      var route = j.routes[0];
      routeLayer.clearLayers();
      var line = L.geoJSON(route.geometry, { style: { color: '#f42a41', weight: 5, opacity: 0.9 } }).addTo(routeLayer);
      L.marker([a.properties.lat, a.properties.lng], { title: 'শুরু' }).bindTooltip('শুরু: ' + a.properties.name).addTo(routeLayer);
      L.marker([b.properties.lat, b.properties.lng], { title: 'গন্তব্য' }).bindTooltip('গন্তব্য: ' + b.properties.name).addTo(routeLayer);
      map.fitBounds(line.getBounds(), { padding: [40, 40] });
      routeInfo.innerHTML = 'দূরত্ব: <b>' + fmtKm(route.distance) + '</b> · আনুমানিক সময়: <b>' + fmtDur(route.duration) + '</b>';
    }).catch(function (err) {
      routeInfo.textContent = 'রুট সার্ভিস থেকে তথ্য পাওয়া যায়নি (' + err.message + '). ইন্টারনেট বা সার্ভিসের অবস্থা দেখে আবার চেষ্টা করুন।';
    });
  });
  document.getElementById('routeClear').addEventListener('click', function () {
    routeLayer.clearLayers();
    routeInfo.textContent = '';
  });

  /* ---------- distance measurement ---------- */
  var measuring = false, measurePts = [], measureLayer = L.layerGroup().addTo(map);
  var measureBar = document.getElementById('measureBar'), measureText = document.getElementById('measureText');
  var distBtn = document.getElementById('distBtn');

  // Great-circle (haversine) distance in metres
  function haversine(p, q) {
    var R = 6371008.8, toRad = Math.PI / 180;
    var dLat = (q.lat - p.lat) * toRad, dLng = (q.lng - p.lng) * toRad;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(p.lat * toRad) * Math.cos(q.lat * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function redrawMeasure() {
    measureLayer.clearLayers();
    var total = 0;
    measurePts.forEach(function (p, i) {
      L.circleMarker(p, { radius: 5, color: '#fff', weight: 2, fillColor: '#f42a41', fillOpacity: 1 }).addTo(measureLayer);
      if (i > 0) total += haversine(measurePts[i - 1], p);
    });
    if (measurePts.length > 1) {
      L.polyline(measurePts, { color: '#f42a41', weight: 3, dashArray: '6 6' }).addTo(measureLayer);
    }
    measureText.innerHTML = measurePts.length < 2
      ? 'মানচিত্রে কমপক্ষে দুটি স্থানে ক্লিক করুন'
      : 'মোট দূরত্ব: <b>' + fmtKm(total) + '</b> (' + (total / 1000).toFixed(2) + ' কিমি) · ' + measurePts.length + ' বিন্দু';
  }
  function setMeasure(on) {
    measuring = on;
    distBtn.classList.toggle('active', on);
    distBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    measureBar.hidden = !on;
    map.getContainer().style.cursor = on ? 'crosshair' : '';
    if (on) { measurePts = []; redrawMeasure(); }
    else { measurePts = []; measureLayer.clearLayers(); }
  }
  distBtn.addEventListener('click', function () { setMeasure(!measuring); });
  document.getElementById('measureClear').addEventListener('click', function () { measurePts = []; redrawMeasure(); });
  document.getElementById('measureOff').addEventListener('click', function () { setMeasure(false); });
  map.on('click', function (e) {
    if (!measuring) return;
    measurePts.push(e.latlng);
    redrawMeasure();
  });

  /* ---------- dark mode ---------- */
  var darkBtn = document.getElementById('darkBtn');
  function setDark(on) {
    document.body.classList.toggle('dark', on);
    darkBtn.textContent = on ? '☀️ লাইট মোড' : '🌙 ডার্ক মোড';
    darkBtn.classList.toggle('active', on);
    darkBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    try { localStorage.setItem('bd-map-dark', on ? '1' : '0'); } catch (e) { /* storage unavailable */ }
  }
  darkBtn.addEventListener('click', function () { setDark(!document.body.classList.contains('dark')); });
  var savedDark = null;
  try { savedDark = localStorage.getItem('bd-map-dark'); } catch (e) { savedDark = null; }
  if (savedDark === '1') setDark(true);

  /* ---------- v3 interactions ---------- */

  // Hovering a division in the sidebar previews it on the map
  divList.addEventListener('mouseover', function (e) {
    var b = e.target.closest('.div-btn');
    if (!b) return;
    var n = b.getAttribute('data-div');
    if (divLayers[n] && state.division !== n) {
      divLayers[n].setStyle({ weight: 4, fillOpacity: 0.1, fillColor: divColor(n) });
    }
  });
  divList.addEventListener('mouseout', function (e) {
    var b = e.target.closest('.div-btn');
    if (!b) return;
    var n = b.getAttribute('data-div');
    if (divLayers[n] && state.division !== n) refreshDivisionStyles();
  });

  // Pulse the district marker when a district is selected from anywhere
  var origSelectDistrict = selectDistrict;
  selectDistrict = function (id, zoom) {
    origSelectDistrict(id, zoom);
    var f = distById[id];
    distMarkerLayer.eachLayer(function (m) {
      if (m.options.title === f.properties.name && m._icon) {
        m._icon.classList.remove('pulse');
        void m._icon.offsetWidth;
        m._icon.querySelector('span').classList.add('pulse');
      }
    });
  };

  // Keep the view tidy when the window size changes
  window.addEventListener('resize', function () { map.invalidateSize(); });
})();
