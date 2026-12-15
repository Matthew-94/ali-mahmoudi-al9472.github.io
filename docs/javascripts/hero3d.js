/* Modern hero orbit: elegant orbital paths + network / neural motifs.
   Lightweight canvas animation for the homepage hero. */
(function () {
  var scenes = [];
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function cleanup() {
    scenes.forEach(function (scene) { scene.destroy(); });
    scenes = [];
  }

  function mulberry32(a) {
    return function () {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function HeroOrbit(root) {
    this.root = root;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'hero-orbit-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.reduce = reduceQuery.matches;
    this.pointer = { x: 0.62, y: 0.48, tx: 0.62, ty: 0.48 };
    this.orbits = [];
    this.nodes = [];
    this.edges = [];
    this.nnLayers = [];
    this.nnEdges = [];
    this.t0 = 0;
    this.raf = 0;
    this.onMove = this.handleMove.bind(this);
    this.onLeave = this.handleLeave.bind(this);
    this.onResize = this.resize.bind(this);
    root.innerHTML = '';
    root.appendChild(this.canvas);
    root.addEventListener('pointermove', this.onMove);
    root.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('resize', this.onResize, { passive: true });
    this.resize();
    this.draw(0);
    if (!this.reduce) this.raf = requestAnimationFrame(this.frame.bind(this));
  }

  HeroOrbit.prototype.handleMove = function (event) {
    var rect = this.root.getBoundingClientRect();
    this.pointer.tx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    this.pointer.ty = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  };

  HeroOrbit.prototype.handleLeave = function () {
    this.pointer.tx = 0.62;
    this.pointer.ty = 0.48;
  };

  HeroOrbit.prototype.resize = function () {
    var rect = this.root.getBoundingClientRect();
    this.w = Math.max(320, Math.round(rect.width));
    this.h = Math.max(260, Math.round(rect.height));
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.buildScene();
    this.draw(this.t || 0);
  };

  HeroOrbit.prototype.buildScene = function () {
    var rand = mulberry32(20261215 + this.w + this.h);
    var w = this.w, h = this.h;
    var scale = Math.min(w, h);
    var cx = w * 0.68, cy = h * 0.50;

    this.orbits = [
      { rx: scale * 0.18, ry: scale * 0.075, rot: -0.12, speed: 0.22, phase: 0.10, color: 'rgba(56, 189, 248, 0.26)' },
      { rx: scale * 0.24, ry: scale * 0.115, rot: 0.34, speed: -0.16, phase: 1.85, color: 'rgba(20, 184, 166, 0.23)' },
      { rx: scale * 0.14, ry: scale * 0.22, rot: -0.72, speed: 0.12, phase: 3.00, color: 'rgba(139, 92, 246, 0.20)' }
    ];

    this.nodes = [];
    var count = w > 960 ? 30 : 22;
    for (var i = 0; i < count; i++) {
      var x = lerp(w * 0.40, w * 0.97, rand());
      var y = lerp(h * 0.12, h * 0.86, rand());
      var drift = (rand() - 0.5) * 12;
      var depth = rand();
      this.nodes.push({
        x: x,
        y: y,
        baseX: x,
        baseY: y,
        driftX: (rand() - 0.5) * 8,
        driftY: (rand() - 0.5) * 8,
        r: depth > 0.72 ? 3.2 : depth > 0.38 ? 2.4 : 1.8,
        hue: depth > 0.82 ? 'sky' : depth > 0.50 ? 'teal' : 'ink',
        phase: rand() * Math.PI * 2,
        t: rand() * 5 + drift
      });
    }

    this.edges = [];
    var threshold = scale * 0.22;
    var maxDegree = 4;
    var degree = new Array(this.nodes.length).fill(0);
    for (var a = 0; a < this.nodes.length; a++) {
      var choices = [];
      for (var b = a + 1; b < this.nodes.length; b++) {
        var d = dist(this.nodes[a], this.nodes[b]);
        if (d < threshold) choices.push({ i: b, d: d });
      }
      choices.sort(function (m, n) { return m.d - n.d; });
      for (var c = 0; c < choices.length && degree[a] < maxDegree; c++) {
        var j = choices[c].i;
        if (degree[j] >= maxDegree) continue;
        this.edges.push({ a: a, b: j, d: choices[c].d, pulse: rand() * Math.PI * 2 });
        degree[a]++; degree[j]++;
      }
    }

    var layers = w > 960 ? [4, 6, 6, 4, 2] : [3, 5, 5, 3, 2];
    var startX = w * 0.55, endX = w * 0.84;
    var spreadY = h * 0.26;
    var nnCenterY = h * 0.66;
    this.nnLayers = [];
    for (var li = 0; li < layers.length; li++) {
      var arr = [];
      var lx = lerp(startX, endX, li / (layers.length - 1));
      for (var ni = 0; ni < layers[li]; ni++) {
        var ly = nnCenterY + ((ni - (layers[li] - 1) / 2) * (spreadY / Math.max(layers[li] - 1, 1)));
        arr.push({ x: lx, y: ly, r: li === layers.length - 1 ? 3.2 : 2.5, phase: rand() * Math.PI * 2 });
      }
      this.nnLayers.push(arr);
    }
    this.nnEdges = [];
    for (var ll = 0; ll < this.nnLayers.length - 1; ll++) {
      for (var p = 0; p < this.nnLayers[ll].length; p++) {
        for (var q = 0; q < this.nnLayers[ll + 1].length; q++) {
          this.nnEdges.push({ from: this.nnLayers[ll][p], to: this.nnLayers[ll + 1][q], pulse: rand() * Math.PI * 2 });
        }
      }
    }

    this.centerGlow = { x: cx, y: cy, r: scale * 0.23 };
  };

  HeroOrbit.prototype.frame = function (ts) {
    if (!this.t0) this.t0 = ts;
    this.t = (ts - this.t0) / 1000;
    this.draw(this.t);
    this.raf = requestAnimationFrame(this.frame.bind(this));
  };

  HeroOrbit.prototype.drawOrbit = function (t) {
    var ctx = this.ctx;
    var centerX = this.w * (0.68 + (this.pointer.x - 0.62) * 0.03);
    var centerY = this.h * (0.50 + (this.pointer.y - 0.48) * 0.025);

    for (var i = 0; i < this.orbits.length; i++) {
      var orb = this.orbits[i];
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(orb.rot + Math.sin(t * 0.12 + i) * 0.015);
      ctx.beginPath();
      ctx.ellipse(0, 0, orb.rx, orb.ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = orb.color;
      ctx.stroke();

      var ang = orb.phase + t * orb.speed * Math.PI * 2;
      var px = Math.cos(ang) * orb.rx;
      var py = Math.sin(ang) * orb.ry;
      var glow = ctx.createRadialGradient(px, py, 0, px, py, 12);
      glow.addColorStop(0, 'rgba(255,255,255,0.92)');
      glow.addColorStop(0.22, i === 2 ? 'rgba(139,92,246,0.9)' : i === 1 ? 'rgba(20,184,166,0.88)' : 'rgba(56,189,248,0.88)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  HeroOrbit.prototype.drawGraph = function (t) {
    var ctx = this.ctx;
    for (var i = 0; i < this.nodes.length; i++) {
      var n = this.nodes[i];
      n.x = n.baseX + Math.cos(t * 0.35 + n.phase) * n.driftX * 0.22 + (this.pointer.x - 0.62) * 10;
      n.y = n.baseY + Math.sin(t * 0.28 + n.phase) * n.driftY * 0.22 + (this.pointer.y - 0.48) * 7;
    }

    for (var e = 0; e < this.edges.length; e++) {
      var edge = this.edges[e], a = this.nodes[edge.a], b = this.nodes[edge.b];
      var alpha = clamp(0.18 - edge.d / (Math.min(this.w, this.h) * 3.8), 0.05, 0.16);
      ctx.strokeStyle = 'rgba(100, 116, 139,' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (e % 6 === 0) {
        var pulse = (Math.sin(t * 1.15 + edge.pulse) + 1) / 2;
        var mx = lerp(a.x, b.x, pulse), my = lerp(a.y, b.y, pulse);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
        ctx.beginPath();
        ctx.arc(mx, my, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (var j = 0; j < this.nodes.length; j++) {
      var node = this.nodes[j];
      var color = node.hue === 'sky' ? '56, 189, 248' : node.hue === 'teal' ? '20, 184, 166' : '71, 85, 105';
      var glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, node.r * 4.2);
      glow.addColorStop(0, 'rgba(' + color + ',0.62)');
      glow.addColorStop(1, 'rgba(' + color + ',0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(' + color + ',' + (node.hue === 'ink' ? '0.28' : '0.88') + ')';
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  HeroOrbit.prototype.drawNeural = function (t) {
    var ctx = this.ctx;
    for (var i = 0; i < this.nnEdges.length; i++) {
      var edge = this.nnEdges[i];
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(edge.from.x, edge.from.y);
      ctx.lineTo(edge.to.x, edge.to.y);
      ctx.stroke();

      if (i % 7 === 0) {
        var pulse = (Math.sin(t * 1.3 + edge.pulse) + 1) / 2;
        var px = lerp(edge.from.x, edge.to.x, pulse);
        var py = lerp(edge.from.y, edge.to.y, pulse);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (var li = 0; li < this.nnLayers.length; li++) {
      for (var ni = 0; ni < this.nnLayers[li].length; ni++) {
        var n = this.nnLayers[li][ni];
        var g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 10);
        g.addColorStop(0, 'rgba(255,255,255,0.92)');
        g.addColorStop(0.24, 'rgba(139,92,246,0.78)');
        g.addColorStop(1, 'rgba(139,92,246,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(124,58,237,0.88)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  HeroOrbit.prototype.draw = function (t) {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    var center = this.centerGlow;
    var bg = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, center.r);
    bg.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
    bg.addColorStop(0.45, 'rgba(20, 184, 166, 0.06)');
    bg.addColorStop(0.75, 'rgba(139, 92, 246, 0.04)');
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    this.pointer.x = lerp(this.pointer.x, this.pointer.tx, 0.04);
    this.pointer.y = lerp(this.pointer.y, this.pointer.ty, 0.04);

    this.drawGraph(t);
    this.drawOrbit(t);
    this.drawNeural(t);
  };

  HeroOrbit.prototype.destroy = function () {
    cancelAnimationFrame(this.raf);
    this.root.removeEventListener('pointermove', this.onMove);
    this.root.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('resize', this.onResize);
    this.root.innerHTML = '';
  };

  function init() {
    cleanup();
    document.querySelectorAll('[data-hero-canvas]').forEach(function (el) {
      scenes.push(new HeroOrbit(el));
    });
  }

  if (window.document$) window.document$.subscribe(init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
