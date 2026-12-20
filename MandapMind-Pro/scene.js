function venue() {
  const T = THREE,
    canvas = document.querySelector("canvas"),
    r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }),
    s = new T.Scene(),
    c = new T.PerspectiveCamera(36, 1, 0.1, 1500);
  r.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  s.add(new T.HemisphereLight(0xfff8ef, 0xc58378, 1.72));
  const sun = new T.DirectionalLight(0xffeddc, 2.05);
  sun.position.set(-6, 10, 5);
  s.add(sun);
  const gold = 0xc38b3d,
    ivory = 0xffead2,
    pink = 0xc45366,
    rose = 0x8c203c,
    pi = Math.PI;
  let seed = 733;
  function rnd() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  const batch = {},
    obj = new T.Object3D();
  function add(k, x, y, z, w, h, d, col, angle = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.z = angle;
    obj.updateMatrix();
    (batch[k] ??= []).push([obj.matrix.clone(), new T.Color(col)]);
  }
  function post(x, y, z, a, b, col) {
    add("rod", x, y, z, a, b, a, col);
  }
  function ball(x, y, z, a, col) {
    add("orb", x, y, z, a, a, a, col);
  }
  function ring(x, y, z, a, col) {
    add("ring", x, y, z, a, a, a, col);
  }
  function bloom(x, y, z, a) {
    const color = [
      0xe76375, 0xffabb0, 0xffede2, 0xcb2b53, 0x8d1238, 0xe3a879, 0x637448,
    ][Math.floor(7 * rnd())];
    ball(x, y, z, a, color);
    for (let j = 0; j < 5; j++)
      ball(
        x + a * 0.69 * Math.sin(j * 1.257),
        y + a * 0.69 * Math.cos(j * 1.257),
        z + 0.03,
        a * 0.68,
        color,
      );
  }
  const style = d.venue;
  if (style === 0) {
    for (let i = 0; i < 4; i++) {
      post(0, 0.1 + i * 0.2, 0, 5.35 - i * 0.32, 0.2, ivory);
      post(0, 0.17 + i * 0.2, 0, 5.37 - i * 0.32, 0.032, gold);
    }
    for (let side of [-1, 1]) {
      for (let z of [-1.6, 1.6]) {
        const x = side * 3.45;
        post(x, 3.38, z, 0.15, 5.3, gold);
        for (let j = 0; j < 12; j++)
          post(
            x + 0.15 * Math.cos((j * pi) / 6),
            3.45,
            z + 0.15 * Math.sin((j * pi) / 6),
            0.042,
            4.4,
            ivory,
          );
        for (let j = 0; j < 7; j++)
          for (let y of [1 + j * 0.12, 5.89 - j * 0.12])
            post(x, y, z, 0.37 - 0.033 * j, 0.12, j % 2 ? gold : ivory);
        for (let j = 0; j < 60; j++)
          bloom(
            x + 0.23 * Math.sin(j * 0.28),
            1 + j * 0.083,
            z + 0.23 * Math.cos(j * 0.28),
            0.078 + rnd() * 0.06,
          );
      }
      // Gathered silk drapes
      for (let j = 0; j < 26; j++) {
        const pts = [];
        for (let i = 0; i <= 18; i++) {
          let u = i / 18;
          pts.push(
            new T.Vector3(
              side * (3.05 + 0.07 * j + (1.07 - 0.05 * j) * Math.sin(pi * u)),
              0.82 + 5.18 * u,
              -0.35 + 0.09 * Math.sin(j * 1.6),
            ),
          );
        }
        const cloth = new T.Mesh(
          new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, 0.074, 6),
          new T.MeshStandardMaterial({ color: j % 4 ? 0xe79796 : 0xfcb7a9 }),
        );
        s.add(cloth);
      }
      for (let j = 0; j < 100; j++)
        bloom(
          side * (3.2 + rnd() * 1.1),
          0.9 + rnd() * 0.78,
          1 + rnd() * 1.25,
          0.09 + rnd() * 0.12,
        );
      for (let z of [2.65, 3.5]) {
        let x = side * (z === 2.65 ? 2.98 : 2.36);
        post(x, 1.49, z, 0.065, 1.72, gold);
        for (let y of [0.86, 1, 2, 2.22])
          post(x, y, z, y === 1 ? 0.18 : 0.31, 0.1, gold);
        for (let j = 0; j < 6; j++)
          add(
            "orb",
            x + 0.24 * Math.sin(j),
            2.38,
            z + 0.24 * Math.cos(j),
            0.045,
            0.14,
            0.045,
            0xffda70,
          );
      }
    }
    for (let z of [-1.6, 1.6]) {
      add("box", 0, 6, z, 8.2, 0.22, 0.35, gold);
      for (let i = 0; i < 180; i++)
        bloom(
          rnd() * 8.4 - 4.2,
          5.9 + rnd() * 0.54,
          z + rnd() * 0.47,
          0.065 + rnd() * 0.124,
        );
    }
    for (let i = -20; i <= 20; i++) {
      let end = 0.38 + 0.54 * (1 + Math.cos((i * pi) / 5));
      for (let j = 0; j < end; j += 0.11)
        ball(i * 0.194, 5.92 - j, 1.68, 0.054, j % 0.44 < 0.12 ? gold : ivory);
      ball(i * 0.194, 5.92 - end, 1.68, 0.084, gold);
    }
    for (let a of [1.91, 2.03, 2.45]) ring(0, 2.92, -1.53, a, gold);
    for (let i = 0; i < 185; i++) {
      const a = rnd() * pi * 2,
        rad = 2.04 + rnd() * 0.47;
      bloom(
        rad * Math.cos(a),
        2.92 + rad * Math.sin(a),
        -1.45 + rnd() * 0.38,
        0.07 + rnd() * 0.12,
      );
    }
    for (let i = 0; i < 24; i++)
      add(
        "orb",
        0.98 * Math.sin((i * pi) / 12),
        2.95 + 0.98 * Math.cos((i * pi) / 12),
        -1.65,
        0.12,
        0.59,
        0.08,
        gold,
        (-i * pi) / 12,
      );
    ring(0, 2.95, -1.61, 0.44, gold);
    for (let i = -10; i <= 10; i++) {
      add(
        "orb",
        i * 0.131,
        1.64,
        -0.38,
        0.23,
        0.74 - 0.002 * i * i,
        0.26,
        ivory,
      );
      ball(i * 0.131, 2.31 - 0.002 * i * i, -0.38, 0.056, gold);
    }
    add("box", 0, 1.07, 0, 3.3, 0.32, 1.28, gold);
    add("orb", 0, 1.34, 0, 1.79, 0.24, 0.83, ivory);
    for (let k of [-1, 1]) {
      add("orb", k * 1.5, 1.54, 0, 0.24, 0.28, 0.67, gold);
      add("box", k * 0.99, 1.81, 0.09, 0.6, 0.59, 0.27, rose, k * 0.18);
    }
    for (let i = 0; i < 520; i++) {
      let a = rnd() * pi * 2,
        d = 3.85 + rnd() * 0.53;
      add(
        "orb",
        Math.cos(a) * d,
        0.811,
        Math.sin(a) * d,
        0.049,
        0.018,
        0.037,
        rnd() > 0.5 ? pink : rose,
      );
    }
  } else {
    const garden = style === 1,
      base = garden ? 0x235c45 : 0x30213e;
    for (let i = 0; i < 3; i++) {
      add("box", 0, 0.14 + i * 0.28, 0, 10 - i * 0.6, 0.28, 6 - i * 0.45, base);
      add(
        "box",
        0,
        0.26 + i * 0.28,
        0,
        10.02 - i * 0.6,
        0.04,
        6.02 - i * 0.45,
        gold,
      );
    }
    if (garden) {
      for (let side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const x = side * (3 + k * 0.45);
          post(x, 3, -1.6 + k * 0.55, 0.12, 5, 0x754929);
          for (let j = 0; j < 36; j++)
            ball(
              x + rnd() * 2 - 1,
              5 + rnd() * 1.4,
              -2 + rnd() * 2.3,
              0.32 + rnd() * 0.59,
              [0x285136, 0x579151, 0x90b951][j % 3],
            );
        }
        for (let i = 0; i < 18; i++) {
          let x = side * (1.65 + rnd() * 2.3);
          post(x, 1.1, 1.8, 0.12, 0.54, gold);
          ball(x, 1.48, 1.8, 0.17, ivory);
        }
      }
      for (let j = 0; j < 3; j++) ring(0, 3, -1.6, 2.7 + 0.13 * j, gold);
      for (let i = 0; i < 380; i++) {
        let a = rnd() * pi * 1.42 - 0.23 * pi,
          b = 2.7 + rnd() * 0.45;
        const x = Math.cos(a) * b,
          y = 3 + Math.sin(a) * b;
        ball(
          x,
          y,
          -1.4 + rnd() * 0.43,
          0.08 + rnd() * 0.14,
          [ivory, 0xfdf6de, 0x77a24c, 0xe4ad50][i % 4],
        );
        if (i % 14 === 0) post(x, y - 0.54, -1.4, 0.022, 1.1, gold);
      }
      for (let x of [-1.7, 1.7]) post(x, 3, 0, 0.035, 4.8, gold);
      add("box", 0, 1.65, 0, 3.6, 0.25, 1.14, gold);
      add("box", 0, 1.92, 0, 3.4, 0.32, 1.1, ivory);
      for (let x of [-1, 0, 1])
        add(
          "box",
          x,
          2.42,
          -0.3,
          0.9,
          0.9,
          0.33,
          x === 0 ? 0xf1ae60 : base,
          0.16 * x,
        );
    } else {
      for (let i = -6; i <= 6; i++) {
        let h = 6.7 - Math.abs(i) * 0.65;
        add("box", i * 0.72, h / 2 + 0.8, -2, 0.68, h, 0.6, base);
        for (let q of [-1, 1])
          post(i * 0.72 + q * 0.32, h / 2 + 0.8, -1.65, 0.035, h, gold);
        ball(i * 0.72, h + 0.83, -2, 0.115, ivory);
        for (let k = 0; k < 14; k++)
          ball(
            i * 0.72 + rnd() * 0.58 - 0.29,
            1 + rnd() * (h - 0.25),
            -1.63,
            0.027 + rnd() * 0.033,
            ivory,
          );
      }
      for (let j = 0; j < 4; j++)
        ring(0.15 * j, 4.65, -1.34, 1.55 - j * 0.045, gold);
      for (let side of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          let x = side * (2.4 + j * 0.52),
            h = 1 + j * 0.61;
          post(x, 1 + h / 2, 0.4, 0.18, h, gold);
          ball(x, 1 + h, 0.4, 0.23, ivory);
        }
        add("box", side * 1.03, 1.41, 0, 1.4, 0.97, 1, gold);
        add("box", side * 1.03, 2.12, -0.42, 1.31, 1.72, 0.32, 0x64356c);
        add("box", side * 1.03, 1.85, 0, 1.37, 0.35, 1.12, ivory);
      }
    }
  }
  const room = new T.Group();
  s.add(room);
  const hits = [],
    floormat = new T.MeshStandardMaterial({ color: 0xeac69d });
  const floor = new T.Mesh(new T.BoxGeometry(42, 0.18, 27), floormat);
  floor.position.set(0, -0.15, 9);
  room.add(floor);
  for (let i of [-1, 1]) {
    const runner = new T.Mesh(
      new T.BoxGeometry(1.25, 0.04, 17),
      new T.MeshStandardMaterial({ color: rose }),
    );
    runner.position.set(i * 9, 0, 13.5);
    room.add(runner);
  }
  const stool = new T.InstancedMesh(
    new T.BoxGeometry(0.4, 0.13, 0.4),
    new T.MeshStandardMaterial(),
    440,
  );
  const backs = new T.InstancedMesh(
    new T.BoxGeometry(0.4, 0.88, 0.1),
    new T.MeshStandardMaterial(),
    440,
  );
  room.add(stool, backs);
  const pose = new T.Object3D();
  const tableGeo = new T.CylinderGeometry(1, 1.12, 1, 24),
    chairGeo = new T.BoxGeometry(0.36, 0.8, 0.38);
  const fabric = new T.MeshStandardMaterial({ color: ivory }),
    seat = new T.MeshStandardMaterial({ color: rose });
  for (let i = 0; i < 44; i++) {
    let x =
        ((i % 11) - 5) * 3.35 +
        Math.sign((i % 11) - 5) * (Math.abs((i % 11) - 5) > 2 ? 1.4 : 0),
      z = 8 + Math.floor(i / 11) * 3.8;
    if (style === 1) {
      z += Math.abs((i % 11) - 5) * 0.49;
      x *= 0.985;
    }
    if (style === 2) {
      x += Math.floor(i / 11) % 2 ? 0.8 : -0.8;
      z += 0.25;
    }
    const table = new T.Mesh(
      style === 2 ? new T.BoxGeometry(2.12, 1, 1.6) : tableGeo,
      fabric.clone(),
    );
    table.position.set(x, 0.55, z);
    room.add(table);
    hits.push(table);
    for (let j = 0; j < 10; j++) {
      const a = (j * pi) / 5;
      pose.rotation.y = pi / 2 - a;
      pose.position.set(x + 1.35 * Math.cos(a), 0.46, z + 1.35 * Math.sin(a));
      if (style === 2) {
        pose.position.set(
          x + ((j % 5) - 2) * 0.49,
          0.47,
          z + (j < 5 ? 1.1 : -1.1),
        );
        pose.rotation.y = 0;
      }
      pose.updateMatrix();
      stool.setMatrixAt(i * 10 + j, pose.matrix);
      pose.position.set(x + 1.55 * Math.cos(a), 0.44, z + 1.55 * Math.sin(a));
      if (style === 2)
        pose.position.set(
          x + ((j % 5) - 2) * 0.49,
          0.44,
          z + (j < 5 ? 1.32 : -1.32),
        );
      pose.updateMatrix();
      backs.setMatrixAt(i * 10 + j, pose.matrix);
    }
  }
  window.refreshVenue = () => {
    const { tables, venue, focus, heat } = window.hallState();
    floormat.color.set([0xeac69d, 0xacc3ac, 0xc1beda][venue]);
    hits.forEach((mesh, i) => {
      const t = tables[i];
      mesh.material.color.set(
        t.closed
          ? 0x51484b
          : t.id === focus
            ? 0xf2ad2f
            : heat
              ? t.score < 55
                ? 0x75bde2
                : 0xfca772
              : t.access
                ? 0x99d4b1
                : ivory,
      );
      for (let j = 0; j < 10; j++) {
        const col = new T.Color(
          t.closed
            ? 0x504758
            : j < t.guests.length
              ? [rose, 0x295846, 0x463680][venue]
              : 0xffeee0,
        );
        stool.setColorAt(i * 10 + j, col);
        backs.setColorAt(i * 10 + j, col);
      }
    });
    stool.instanceColor.needsUpdate = backs.instanceColor.needsUpdate = true;
    update();
  };
  function decor(geometry, x, y, z, color) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
    mesh.position.set(x, y, z);
    room.add(mesh);
  }
  for (let side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      let z = k * 4.6 - 2,
        x = side * 20.7;
      if (style === 1) {
        decor(new T.CylinderGeometry(0.13, 0.24, 3), x, 1.5, z, 0x775030);
        for (let j = 0; j < 3; j++)
          decor(
            new T.IcosahedronGeometry(1.55 - j * 0.23, 1),
            x,
            3 + j * 0.85,
            z,
            [0x376844, 0x689754, 0x89b36d][j],
          );
      } else {
        decor(new T.CylinderGeometry(0.23, 0.45, 4.5), x, 2.25, z, gold);
        decor(new T.SphereGeometry(0.48), x, 4.65, z, ivory);
      }
    }
  }
  if (style === 2)
    for (let i = -20; i <= 20; i++)
      decor(
        new T.BoxGeometry(0.92, 3 + Math.cos(i) * 2, 0.26),
        i,
        1,
        -4,
        i % 2 ? gold : 0x39254c,
      );
  const ray = new T.Raycaster();
  document.querySelector("#tour").addEventListener("click", (e) => {
    if (e.target !== e.currentTarget) return;
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      c,
    );
    const hit = ray.intersectObjects(hits, false)[0];
    if (hit) window.pickTable(hits.indexOf(hit.object) + 1);
  });
  for (let [k, geo] of Object.entries({
    box: new T.BoxGeometry(),
    orb: new T.SphereGeometry(1, 7, 5),
    ring: new T.TorusGeometry(1, 0.014, 8, 96),
    rod: new T.CylinderGeometry(1, 1, 1, 64),
  })) {
    let mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ roughness: 0.63 }),
      (batch[k] || []).length,
    );
    batch[k]?.forEach(([m, color], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color);
    });
    s.add(mesh);
  }
  let frame,
    turn = 0;
  function draw() {
    frame = null;
    const mobile = innerWidth < 800,
      t = Math.min(1, Math.max(0, scrollY / innerHeight)),
      a = 0.28 - t * 0.63 + turn;
    const dist = Math.max(19 - t * 1.2, 20 / c.aspect);
    const u = Math.max(0, (t - 0.36) / 0.64);
    room.visible = u > 0.03;
    room.scale.setScalar(Math.min(1, u * 4));
    room.position.z = 8 * (1 - room.scale.x);
    const radius = dist * (1 - u) + Math.max(57, 78 / c.aspect) * u;
    c.position.set(
      radius * Math.sin(a) * (0.98 - 0.52 * u),
      radius * (0.23 + 0.52 * u) + 3,
      radius * Math.cos(a) * (0.98 - 0.31 * u) + u * 9,
    );
    c.lookAt(0, 3.05 - 2 * u, u * 9);
    c.setViewOffset(
      innerWidth,
      innerHeight,
      mobile ? 0 : -innerWidth * 0.21 * (1 - t),
      mobile ? -innerHeight * 0.202 * (1 - t) : 0,
      innerWidth,
      innerHeight,
    );

    c.updateProjectionMatrix();
    r.render(s, c);
  }
  function update() {
    if (!frame && scrollY < innerHeight * 2.2)
      frame = requestAnimationFrame(draw);
  }
  function resize() {
    r.setSize(innerWidth, innerHeight, false);
    c.aspect = innerWidth / innerHeight;
    update();
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    document.body.classList.add("fallback");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    document.body.classList.remove("fallback");
    update();
  });
  window.refreshVenue();
  onresize = resize;
  addEventListener("scroll", update);
  resize();
  document.querySelectorAll("[data-turn]").forEach(
    (b) =>
      (b.onclick = () => {
        turn += Number(b.dataset.turn);
        update();
      }),
  );
}
function launchVenue() {
  try {
    venue();
  } catch (e) {
    console.warn(e);
    document.body.classList.add("fallback");
  }
}
