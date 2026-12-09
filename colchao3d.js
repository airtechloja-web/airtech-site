/*
 * colchao3d.js — colchão de camadas em 3D (three.js r128, global THREE).
 * Uso:  Colchao3D.mount('#colchao-3d', { fallbackImage: './colchao-freshtouch.jpg' });
 * Texturas reais ficam na pasta tex/ (recortes das fotos). Passe { textures: {...} } para mudar os caminhos.
 * O container precisa ter altura definida (ex.: height:70vh) e fica com fundo transparente,
 * então a sua área azul aparece por trás. Arraste para girar; duplo clique ou botão explode/monta.
 */
(function (g) {
  'use strict';
  var T3 = g.THREE;

  /* ---------- geometria ---------- */
  function rr(P, w, h, r) {
    var s = new P(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  /* laje de cantos arredondados e bordas suaves; grupo 0 = faces (cima/baixo), grupo 1 = laterais */
  function slabGeo(w, d, t, r, bev, hole) {
    var sh = rr(T3.Shape, w, d, r);
    if (hole) sh.holes.push(rr(T3.Path, w - hole * 2, d - hole * 2, r * 0.5));
    var geo = new T3.ExtrudeGeometry(sh, { depth: t - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 14 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, -(t / 2 - bev), 0);
    return geo;
  }

  /* ---------- texturas procedurais ---------- */
  function cv(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function tex(c, rx, ry, srgb, aniso) {
    var t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso;
    if (srgb) t.encoding = T3.sRGBEncoding; return t;
  }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function quiltCanvas() {
    return cv(512, 512, function (c, w, h) {
      c.fillStyle = '#5b9fe8'; c.fillRect(0, 0, w, h);
      var gr = c.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, 280);
      gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,10,60,.22)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      function dia(dx, dy, col, lw) {
        var half = w / 2;
        c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([28, 16]); c.beginPath();
        c.moveTo(0 + dx, half + dy); c.lineTo(half + dx, 0 + dy); c.lineTo(w + dx, half + dy); c.lineTo(half + dx, h + dy); c.closePath(); c.stroke();
      }
      dia(6, 6, 'rgba(0,20,80,.35)', 7); dia(0, 0, 'rgba(225,240,255,.6)', 5);
    });
  }
  function topCanvas(bump) {
    return cv(1024, 1024, function (c, w, h) {
      var R = rng(11), i, k;
      c.fillStyle = bump ? '#8a8a8a' : '#eef2f9'; c.fillRect(0, 0, w, h);
      if (!bump) {
        for (i = 0; i < 30; i++) {
          var cx = R() * w, cy = R() * h, rot = R() * 6.28, sc = 0.7 + R() * 0.8;
          for (k = 0; k < 7; k++) {
            c.save(); c.translate(cx, cy); c.rotate(rot + k * 0.9); c.scale(sc, sc);
            c.fillStyle = 'rgba(66,108,205,' + (0.35 + R() * 0.3) + ')'; c.beginPath(); c.ellipse(0, -34, 11, 40, 0, 0, 6.28); c.fill(); c.restore();
          }
        }
      }
      var n = 9, p = w / n;
      for (var r = -1; r <= n; r++) for (var q = -1; q <= n; q++) {
        var x = q * p + (r % 2 ? p / 2 : 0), y = r * p, gg = c.createRadialGradient(x, y, 2, x, y, p * 0.62);
        if (bump) { gg.addColorStop(0, '#202020'); gg.addColorStop(1, '#8a8a8a'); }
        else { gg.addColorStop(0, 'rgba(70,95,160,.55)'); gg.addColorStop(1, 'rgba(70,95,160,0)'); }
        c.fillStyle = gg; c.fillRect(x - p, y - p, p * 2, p * 2);
      }
    });
  }
  function noiseCanvas() {
    return cv(128, 128, function (c, w, h) {
      var R = rng(5), d = c.createImageData(w, h);
      for (var i = 0; i < d.data.length; i += 4) { var v = 110 + R() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      c.putImageData(d, 0, 0);
    });
  }
  function shadowTex() {
    return new T3.CanvasTexture(cv(256, 256, function (c) {
      var gr = c.createRadialGradient(128, 128, 10, 128, 128, 128);
      gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    }));
  }

  /* mola helicoidal (curva suave que passa por pontos de uma hélice) */
  function helixCurve() {
    var pts = [], k, a;
    for (k = 0; k <= 120; k++) {
      a = (k / 120) * Math.PI * 2 * 3.2;
      pts.push(new T3.Vector3(Math.cos(a) * 0.108, (k / 120 - 0.5) * 0.27, Math.sin(a) * 0.108));
    }
    return new T3.CatmullRomCurve3(pts);
  }

  /* ---------- montagem ---------- */
  function mount(target, opts) {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) { console.warn('Colchao3D: container não encontrado'); return null; }
    opts = Object.assign({ exploded: true, autoRotate: true, fallbackImage: null, textures: null, width: 3.4, depth: 2.345 }, opts || {});
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = opts.width, D = opts.depth, GAP = 0.14;

    var renderer;
    try { renderer = new T3.WebGLRenderer({ antialias: true, alpha: true }); }
    catch (e) {
      if (opts.fallbackImage) {
        var fallback = document.createElement('img');
        fallback.alt = 'Colchão';
        fallback.src = opts.fallbackImage;
        fallback.dataset.colchao3dFallback = 'true';
        fallback.style.cssText = 'position:absolute;inset:0;z-index:0;width:100%;height:100%;object-fit:contain;pointer-events:none';
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.insertBefore(fallback, el.firstChild);
      }
      return null;
    }
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var cvs = renderer.domElement;
    cvs.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    el.appendChild(cvs);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.toneMapping = T3.NoToneMapping;
    renderer.outputEncoding = T3.sRGBEncoding;
    var an = renderer.capabilities.getMaxAnisotropy();

    var scene = new T3.Scene(), camera = new T3.PerspectiveCamera(38, 1, 0.1, 100);

    /* iluminação de estúdio procedural */
    var env = new T3.Scene();
    env.add(new T3.Mesh(new T3.SphereGeometry(20, 32, 16), new T3.MeshBasicMaterial({ color: 0x07182e, side: T3.BackSide })));
    [[0xffffff, 0, 11, 0, 12, 9, 6], [0x7fdcff, 10, 2, 4, 6, 8, 3], [0xffffff, -9, 3, 7, 6, 7, 4], [0x6f7dff, 0, 1, -12, 14, 6, 2]].forEach(function (a) {
      var m = new T3.Mesh(new T3.PlaneGeometry(a[4], a[5]), new T3.MeshBasicMaterial({ color: new T3.Color(a[0]).multiplyScalar(a[6]), side: T3.DoubleSide }));
      m.position.set(a[1], a[2], a[3]); m.lookAt(0, 0, 0); env.add(m);
    });
    var pm = new T3.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
    var sun = new T3.DirectionalLight(0xffffff, 0.45); sun.position.set(3, 6, 4); scene.add(sun, new T3.HemisphereLight(0xcfe8ff, 0x06203a, 0.3));
    var rimL = new T3.DirectionalLight(0x7fd0ff, 0.5); rimL.position.set(-4, 2, -6); scene.add(rimL);

    /* texturas reais (recortes das suas fotos); se não carregarem, ficam as procedurais */
    var TEX = Object.assign({ top: 'tex/top.jpg', topBump: 'tex/top_bump.jpg', sideTop: 'tex/side_top.jpg', sideBase: 'tex/side_base.jpg' }, opts.textures || {});
    var loader = new T3.TextureLoader();
    function photo(url, fn) { if (!url) return; loader.load(url, function (t) { t.encoding = T3.sRGBEncoding; t.anisotropy = an; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; fn(t); }, undefined, function () {}); }
    /* a foto já traz a luz: entra como cor base (emissiva) + um pouco de luz da cena para dar volume ao girar */
    function lit(m, t) { m.map = t; m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = 0.35; m.color.set(0xffffff); m.needsUpdate = true; }
    var quilt = tex(quiltCanvas(), 1 / 0.28, 1 / 0.28, true, an);
    function sideMat(url, w, t, bev, col, useQuilt) {
      var m = new T3.MeshStandardMaterial({ color: col, roughness: 0.9, envMapIntensity: 0.25 });
      if (useQuilt) { m.map = quilt; m.bumpMap = quilt; m.bumpScale = 0.22; m.color.set(0xffffff); }
      photo(url, function (tx) { tx.repeat.set(1 / w, -1 / t); tx.offset.set(0.5, (1 + bev) / t); lit(m, tx); if (useQuilt) { m.bumpMap = tx; m.bumpScale = 0.8; m.needsUpdate = true; } });
      return m;
    }
    var topMat = new T3.MeshStandardMaterial({ map: tex(topCanvas(false), 1 / W, 1 / D, true, an), bumpMap: tex(topCanvas(true), 1 / W, 1 / D, false, an), bumpScale: 2.4, roughness: 0.92, envMapIntensity: 0.25 });
    topMat.map.offset.set(0.5, 0.5); topMat.bumpMap.offset.set(0.5, 0.5);
    photo(TEX.top, function (tx) {
      tx.repeat.set(1 / W, 1 / D); tx.offset.set(0.5, 0.5); lit(topMat, tx);
      photo(TEX.topBump, function (bt) { bt.encoding = T3.LinearEncoding; bt.repeat.copy(tx.repeat); bt.offset.copy(tx.offset); topMat.bumpMap = bt; topMat.bumpScale = 2; topMat.needsUpdate = true; });
    });
    var grain = tex(noiseCanvas(), 5, 4, false, an);
    function cap(c) { return new T3.MeshStandardMaterial({ color: c, roughness: 0.85, bumpMap: grain, bumpScale: 0.5, envMapIntensity: 0.3 }); }
    var glass = new T3.MeshPhysicalMaterial({ color: 0x3fd0f5, transparent: true, opacity: 0.45, roughness: 0.15, clearcoat: 1, depthWrite: false });
    /* camadas de baixo para cima, com as proporções medidas na foto */
    var layers = [], pivot = new T3.Group(); scene.add(pivot);
    function add(obj, h) { pivot.add(obj); layers.push({ o: obj, h: h }); }
    var supportLayerHeight = 0.32, HS = 0.30, HC = 0.26, HT = 0.24;

    var spr = new T3.Group();
    var pw = W * 0.97, pd = D * 0.97;
    var plate = new T3.Mesh(slabGeo(pw, pd, 0.06, 0.19, 0.015), glass); plate.position.y = -0.12; spr.add(plate);
    var rim = new T3.Mesh(slabGeo(pw, pd, 0.24, 0.19, 0.015, 0.12), glass); rim.position.y = -0.03; spr.add(rim);
    var cols = 10, rows = 8, n = cols * rows, wx = W * 0.86, wz = D * 0.86;
    var pockets = new T3.InstancedMesh(new T3.CylinderGeometry(0.1, 0.1, 0.26, 20), new T3.MeshStandardMaterial({ color: 0xe9f2f8, roughness: 0.55, envMapIntensity: 0.6 }), n);
    var coils = new T3.InstancedMesh(new T3.TubeGeometry(helixCurve(), 100, 0.016, 6, false), new T3.MeshStandardMaterial({ color: 0xd8b878, metalness: 0.85, roughness: 0.35, envMapIntensity: 1.3 }), n);
    var dm = new T3.Object3D(), idx = 0, rv = rng(9);
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      dm.position.set(-wx / 2 + (i + 0.5) * wx / cols, 0.02, -wz / 2 + (j + 0.5) * wz / rows); dm.rotation.y = rv() * 6.283; dm.scale.set(1, 0.97 + rv() * 0.06, 1); dm.updateMatrix();
      pockets.setMatrixAt(idx, dm.matrix); coils.setMatrixAt(idx, dm.matrix); idx++;
    }
    spr.add(pockets, coils); add(spr, HS);

    var upperLayerWidth = W * 0.95, upperLayerDepth = D * 0.95;
    var foamColor = Number.isInteger(opts.foamColor) ? opts.foamColor : 0x5ab9de;
    add(new T3.Mesh(slabGeo(upperLayerWidth, upperLayerDepth, HC, 0.2, 0.06), [cap(foamColor), sideMat(TEX.foamCyan, upperLayerWidth, HC, 0.06, foamColor, false)]), HC);
    add(new T3.Mesh(slabGeo(upperLayerWidth, upperLayerDepth, HT, 0.2, 0.06), [topMat, sideMat(TEX.sideTop, upperLayerWidth, HT, 0.06, 0x5f93c4, true)]), HT);

    // Keep the remaining layers at their original vertical coordinates.
    var total = supportLayerHeight + layers.reduce(function (s, l) { return s + l.h; }, 0), cum = supportLayerHeight;
    layers.forEach(function (l, i) { l.y0 = cum + l.h / 2 - total / 2; l.y1 = l.y0 + (i - 1) * GAP; cum += l.h; });

    var shadow = new T3.Mesh(new T3.PlaneGeometry(W * 1.5, D * 1.5), new T3.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    var glowTex = new T3.CanvasTexture(cv(256, 256, function (c) {
      var gr = c.createRadialGradient(128, 128, 4, 128, 128, 128);
      gr.addColorStop(0, 'rgba(90,190,255,.55)'); gr.addColorStop(1, 'rgba(90,190,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    }));
    var glow = new T3.Mesh(new T3.PlaneGeometry(W * 2.1, D * 2.1), new T3.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2; scene.add(glow);

    /* botão e interação */
    var btn = document.createElement('button'); btn.type = 'button';
    btn.style.cssText = 'position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:10px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(8,30,60,.55);color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(8px)';
    el.appendChild(btn);
    var exTarget = opts.exploded ? 1 : 0, ex = (opts.intro !== false && !reduce && exTarget) ? 0 : exTarget;
    var layerSeparation = 0.09, layerScale = 1.08;
    function label() { btn.textContent = exTarget ? 'Montar colchão' : 'Explodir camadas'; }
    function toggle(v) { exTarget = typeof v === 'boolean' ? (v ? 1 : 0) : (exTarget ? 0 : 1); label(); }
    function setActiveLayer(index) {
      if (!Number.isInteger(index) || index < -1 || index >= layers.length) {
        throw new RangeError('Colchao3D: índice de camada inválido');
      }
      exTarget = 0; label();
      layers.forEach(function (l, i) {
        l.selectionOffsetTarget = index < 0 || i === index ? 0 : (i > index ? layerSeparation : -layerSeparation);
        l.selectionScaleTarget = i === index ? layerScale : 1;
      });
    }
    layers.forEach(function (l) {
      l.selectionOffset = 0;
      l.selectionOffsetTarget = 0;
      l.selectionScale = 1;
      l.selectionScaleTarget = 1;
    });
    label();
    btn.addEventListener('click', function () { toggle(); });
    if (opts.toggleOnDoubleClick !== false) cvs.addEventListener('dblclick', function () { toggle(); });

    var orbit = new T3.Quaternion(), yawRotation = new T3.Quaternion(), localRotation = new T3.Quaternion();
    var worldUp = new T3.Vector3(0, 1, 0), localRight = new T3.Vector3(1, 0, 0), localForward = new T3.Vector3(0, 0, 1);
    var pointers = Object.create(null), dragPointer = null, pinchDistance = 0, pinchAngle = 0;
    var zoom = 1, minZoom = 0.9, maxZoom = 1.7, idle = 0;
    camera.position.set(Math.sin(-0.55) * Math.cos(0.32) * 8.6, Math.sin(0.32) * 8.6, Math.cos(-0.55) * Math.cos(0.32) * 8.6);
    camera.lookAt(0, 0, 0);
    orbit.copy(camera.quaternion);

    function pointerIds() { return Object.keys(pointers); }
    function measureGesture() {
      var ids = pointerIds();
      if (ids.length < 2) return null;
      var first = pointers[ids[0]], second = pointers[ids[1]];
      return {
        distance: Math.hypot(second.x - first.x, second.y - first.y),
        angle: Math.atan2(second.y - first.y, second.x - first.x),
      };
    }
    function applyZoom(value) { zoom = Math.max(minZoom, Math.min(maxZoom, value)); }
    cvs.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      cvs.setPointerCapture(e.pointerId);
      idle = 0;
      if (pointerIds().length === 1) {
        dragPointer = e.pointerId;
        cvs.style.cursor = 'grabbing';
      } else {
        dragPointer = null;
        var gesture = measureGesture();
        if (gesture) { pinchDistance = gesture.distance; pinchAngle = gesture.angle; }
      }
    });
    cvs.addEventListener('pointermove', function (e) {
      var pointer = pointers[e.pointerId];
      if (!pointer) return;
      var dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
      pointer.x = e.clientX; pointer.y = e.clientY;
      var ids = pointerIds();
      if (ids.length >= 2) {
        var gesture = measureGesture();
        if (!gesture) return;
        if (pinchDistance > 0) applyZoom(zoom * gesture.distance / pinchDistance);
        if (pinchDistance > 0) {
          var twist = gesture.angle - pinchAngle;
          localRotation.setFromAxisAngle(new T3.Vector3(0, 0, 1), twist);
          orbit.multiply(localRotation).normalize();
        }
        pinchDistance = gesture.distance;
        pinchAngle = gesture.angle;
      } else if (dragPointer === e.pointerId) {
        yawRotation.setFromAxisAngle(worldUp, -dx * 0.008);
        localRotation.setFromAxisAngle(localRight, -dy * 0.008);
        orbit.premultiply(yawRotation).multiply(localRotation).normalize();
      }
      idle = 0;
    });
    function endPointer(e) {
      delete pointers[e.pointerId];
      var ids = pointerIds();
      if (ids.length === 1) {
        dragPointer = Number(ids[0]);
        cvs.style.cursor = 'grabbing';
        pinchDistance = 0;
      } else if (!ids.length) {
        dragPointer = null;
        pinchDistance = 0;
        cvs.style.cursor = 'grab';
      } else {
        var gesture = measureGesture();
        if (gesture) { pinchDistance = gesture.distance; pinchAngle = gesture.angle; }
      }
    }
    cvs.addEventListener('pointerup', endPointer);
    cvs.addEventListener('pointercancel', endPointer);
    cvs.addEventListener('lostpointercapture', endPointer);
    cvs.addEventListener('wheel', function (e) {
      e.preventDefault();
      applyZoom(zoom * Math.exp(-e.deltaY * 0.001));
      idle = 0;
    }, { passive: false });

    function resize() { var w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; if (ro) ro.observe(el); else addEventListener('resize', resize);
    resize();

    var visible = true, io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !raf) frame();
      else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    }) : null; if (io) io.observe(el);

    var clock = new T3.Clock(), raf = 0, dead = false, T = 0;
    function frame() {
      raf = 0;
      if (dead || !visible) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(clock.getDelta(), 0.05); T += dt;
      ex += (exTarget - ex) * (1 - Math.exp(-dt * (reduce ? 20 : 5)));
      var e = ex * ex * (3 - 2 * ex);
      layers.forEach(function (l, i) {
        var q = Math.max(0, Math.min(1, (ex - i * 0.07) / 0.72)); q = q * q * (3 - 2 * q);
        var settle = 1 - Math.exp(-dt * (reduce ? 20 : 6));
        l.selectionOffset += (l.selectionOffsetTarget - l.selectionOffset) * settle;
        l.selectionScale += (l.selectionScaleTarget - l.selectionScale) * settle;
        l.o.position.y = l.y0 + (l.y1 - l.y0) * q + l.selectionOffset + (reduce ? 0 : Math.sin(T * 0.9 + i * 1.7) * 0.012 * ex);
        l.o.scale.setScalar(l.selectionScale);
        l.o.rotation.y = reduce ? 0 : Math.sin(T * 0.35 + i * 1.3) * 0.035 * ex;
      });
      shadow.position.y = layers[0].o.position.y - 0.3; glow.position.y = shadow.position.y - 0.01;
      if (!pointerIds().length) {
        idle += dt;
        if (opts.autoRotate && !reduce && idle > 3) {
          yawRotation.setFromAxisAngle(worldUp, dt * 0.12);
          orbit.premultiply(yawRotation).normalize();
        }
      }
      var r = 8.6 / Math.min(1, camera.aspect * 0.8) / zoom;
      camera.position.copy(localForward).multiplyScalar(r).applyQuaternion(orbit);
      camera.quaternion.copy(orbit);
      renderer.render(scene, camera);
    }
    frame();

    return {
      setExploded: toggle,
      setActiveLayer: setActiveLayer,
      dispose: function () {
        dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); renderer.dispose();
        el.removeChild(cvs); el.removeChild(btn);
      }
    };
  }

  g.Colchao3D = { mount: mount };
})(window);
