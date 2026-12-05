/* Hero scene: a bi-level network in 3D.
   Upper plane  = policy maker (leader).
   Lower plane  = operators and travelers (follower).
   Violet neural network in between = machine learning / AI that speeds up the solution.
   Light pulses travel down (decision) and back up (response). */
(function () {
  var KEY = "__heroScene";
  var DARK, LIGHT, T;

  function glow() {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var g = c.getContext("2d");
    var r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.3, "rgba(255,255,255,0.8)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  // jittered grid so nodes look like a real network, not random noise
  function nodes(cols, rows, w, d, y) {
    var out = [];
    for (var i = 0; i < cols; i++) {
      for (var j = 0; j < rows; j++) {
        out.push(new THREE.Vector3(
          (i / (cols - 1) - 0.5) * w + (Math.random() - 0.5) * (w / cols) * 0.7,
          y,
          (j / (rows - 1) - 0.5) * d + (Math.random() - 0.5) * (d / rows) * 0.7
        ));
      }
    }
    return out;
  }

  function nearest(list, from, k) {
    return list
      .map(function (v) { return { v: v, d: v.distanceToSquared(from) }; })
      .filter(function (o) { return o.d > 0; })
      .sort(function (a, b) { return a.d - b.d; })
      .slice(0, k)
      .map(function (o) { return o.v; });
  }

  function links(list, k) {
    var pairs = [], seen = {};
    list.forEach(function (a, i) {
      nearest(list, a, k).forEach(function (b) {
        var j = list.indexOf(b), key = i < j ? i + "-" + j : j + "-" + i;
        if (!seen[key]) { seen[key] = 1; pairs.push([a, b]); }
      });
    });
    return pairs;
  }

  function segments(pairs, color, opacity) {
    var a = [];
    pairs.forEach(function (p) { a.push(p[0].x, p[0].y, p[0].z, p[1].x, p[1].y, p[1].z); });
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: Math.min(1, opacity * T.k), depthWrite: false }));
  }

  function dots(list, color, size, tex) {
    var a = [];
    list.forEach(function (v) { a.push(v.x, v.y, v.z); });
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({
      color: color, size: size, map: tex, transparent: true, depthWrite: false,
      blending: T.blend, sizeAttenuation: true
    }));
  }

  function slab(y, w, d, color) {
    var geo = new THREE.PlaneGeometry(w, d), grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: T.slab, side: THREE.DoubleSide, depthWrite: false })));
    grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.4 })));
    grp.rotation.x = -Math.PI / 2;
    grp.position.y = y;
    return grp;
  }

  function init() {
    if (window[KEY]) { window[KEY].dispose(); window[KEY] = null; }
    var host = document.querySelector("[data-hero-canvas]");
    if (!host || !window.THREE) return;

    DARK = { sky: 0x38bdf8, emerald: 0x34d399, violet: 0xa78bfa, pulse: 0xe0f2fe, npulse: 0xede9fe, blend: THREE.AdditiveBlending, k: 1, slab: 0.07 };
    LIGHT = { sky: 0x0284c7, emerald: 0x059669, violet: 0x7c3aed, pulse: 0x0f172a, npulse: 0x4c1d95, blend: THREE.NormalBlending, k: 1.45, slab: 0.06 };
    T = document.body.getAttribute("data-md-color-scheme") === "slate" ? DARK : LIGHT;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) { return; } // no WebGL: the CSS gradient stays as the hero background

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    var FOV = 40, DIST = 11;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.set(0, 1.4, DIST);
    camera.lookAt(0, 0, 0);

    var W = 7, D = 5, TOP = 1.6, BOTTOM = -1.6;
    var tex = glow();
    var leader = nodes(4, 3, W, D, TOP);
    var follower = nodes(9, 5, W, D, BOTTOM);

    var vertical = [];
    leader.forEach(function (a) { nearest(follower, new THREE.Vector3(a.x, BOTTOM, a.z), 4).forEach(function (b) { vertical.push([a, b]); }); });

    var group = new THREE.Group();
    group.add(slab(TOP, W + 0.8, D + 0.8, T.sky), slab(BOTTOM, W + 0.8, D + 0.8, T.emerald));
    group.add(segments(links(leader, 2), T.sky, 0.55), segments(links(follower, 2), T.emerald, 0.4));
    group.add(segments(vertical, T.pulse, 0.1));
    group.add(dots(leader, T.sky, 0.55, tex), dots(follower, T.emerald, 0.32, tex));

    // travelling pulses
    var P = reduce ? 0 : 34, pulse = [], pos = new Float32Array(P * 3);
    for (var i = 0; i < P; i++) pulse.push({ link: vertical[Math.floor(Math.random() * vertical.length)], t: Math.random(), s: 0.12 + Math.random() * 0.1 });
    var pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var pulses = new THREE.Points(pg, new THREE.PointsMaterial({ color: T.pulse, size: 0.3, map: tex, transparent: true, depthWrite: false, blending: T.blend }));
    group.add(pulses);

    // neural network between the layers: the machine-learning / AI part
    var cols = [3, 5, 5, 2], net = [], netEdges = [];
    cols.forEach(function (n, c) {
      var col = [];
      for (var k = 0; k < n; k++) {
        col.push(new THREE.Vector3(-2.3 + c * (4.6 / (cols.length - 1)), (k - (n - 1) / 2) * 0.32 + (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.9));
      }
      net.push(col);
    });
    for (var c = 0; c < net.length - 1; c++) net[c].forEach(function (a) { net[c + 1].forEach(function (b) { netEdges.push([a, b]); }); });
    group.add(segments(netEdges, T.violet, 0.3), dots([].concat.apply([], net), T.violet, 0.42, tex));

    var NP = reduce ? 0 : 30, npulse = [], npos = new Float32Array(NP * 3);
    for (var m = 0; m < NP; m++) npulse.push({ link: netEdges[Math.floor(Math.random() * netEdges.length)], t: Math.random(), s: 0.45 + Math.random() * 0.3 });
    var ng = new THREE.BufferGeometry();
    ng.setAttribute("position", new THREE.BufferAttribute(npos, 3));
    group.add(new THREE.Points(ng, new THREE.PointsMaterial({ color: T.npulse, size: 0.24, map: tex, transparent: true, depthWrite: false, blending: T.blend })));
    scene.add(group);

    var target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    var hero = host.parentElement;
    function onMove(e) {
      var r = hero.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    function onLeave() { target.x = target.y = 0; }

    function resize() {
      var w = host.clientWidth, h = host.clientHeight || 1, aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      var vh = 2 * DIST * Math.tan((FOV * Math.PI) / 360), vw = vh * aspect;
      var wide = aspect > 1.4;
      group.position.x = wide ? vw * 0.21 : 0;
      group.scale.setScalar(Math.min(1, (vw * (wide ? 0.36 : 0.95)) / (W + 1)));
      if (reduce) draw(0);
    }

    function draw(t) {
      cur.x += (target.x - cur.x) * 0.05;
      cur.y += (target.y - cur.y) * 0.05;
      group.rotation.y = reduce ? -0.45 : Math.sin(t * 0.22) * 0.75 + cur.x * 0.3;
      group.rotation.x = 0.26 + cur.y * 0.12;
      var arr = pg.attributes.position.array;
      pulse.forEach(function (p, i) {
        p.t = (p.t + p.s * 0.016) % 1;
        var down = p.t < 0.5, k = down ? p.t * 2 : (p.t - 0.5) * 2;
        var a = down ? p.link[0] : p.link[1], b = down ? p.link[1] : p.link[0];
        arr[i * 3] = a.x + (b.x - a.x) * k;
        arr[i * 3 + 1] = a.y + (b.y - a.y) * k;
        arr[i * 3 + 2] = a.z + (b.z - a.z) * k;
      });
      pg.attributes.position.needsUpdate = true;
      var na = ng.attributes.position.array;
      npulse.forEach(function (p, i) {
        p.t += p.s * 0.016;
        if (p.t >= 1) { p.t = 0; p.link = netEdges[Math.floor(Math.random() * netEdges.length)]; }
        na[i * 3] = p.link[0].x + (p.link[1].x - p.link[0].x) * p.t;
        na[i * 3 + 1] = p.link[0].y + (p.link[1].y - p.link[0].y) * p.t;
        na[i * 3 + 2] = p.link[0].z + (p.link[1].z - p.link[0].z) * p.t;
      });
      ng.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    }

    var raf = 0, running = false, clock = new THREE.Clock();
    function loop() { raf = requestAnimationFrame(loop); draw(clock.getElapsedTime()); }
    function start() { if (!running && !reduce) { running = true; loop(); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    var io = new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); });
    var ro = new ResizeObserver(resize);
    io.observe(host);
    ro.observe(host);
    if (!reduce) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }
    resize();

    var mo = new MutationObserver(init);
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });

    window[KEY] = {
      dispose: function () {
        mo.disconnect(); stop(); io.disconnect(); ro.disconnect();
        hero.removeEventListener("pointermove", onMove);
        hero.removeEventListener("pointerleave", onLeave);
        scene.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        tex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }

  // Material's instant navigation swaps the page without a reload, so re-run on every page view
  if (window.document$) document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();
