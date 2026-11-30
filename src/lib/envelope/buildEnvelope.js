/* ==========================================================================
   Real folded envelope geometry
   Every panel is an extruded solid with a small bevel. Panels sit on
   distinct z layers so their cut edges occlude and cast real shadows.
   ========================================================================== */

import * as THREE from 'three';

export const ENVELOPE = {
  width: 2.8,
  height: 1.95,
  paperDepth: 0.018,
  flapLength: 1.28,
  flapDepth: 0.014,
  sealRadius: 0.23,
  sealDepth: 0.045,
  cardWidth: 2.3,
  cardHeight: 1.44,
  cardDepth: 0.014,
  layers: {
    back: 0,
    liner: 0.024,
    card: 0.038,
    bottomFlap: 0.05,
    sideFlap: 0.07,
    topFlap: 0.095,
  },
};

const { width: W, height: H } = ENVELOPE;

/* -----------------------------------------------------------------------
   Shape helpers
   ----------------------------------------------------------------------- */
function roundedRectShape(width, height, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  shape.closePath();
  return shape;
}

function extrude(shape, depth, bevel = 0.0025) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 18,
    steps: 1,
  });
}

function topFlapShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, 0);
  shape.lineTo(W / 2, 0);
  shape.lineTo(W / 2, -ENVELOPE.flapLength * 0.61);
  shape.quadraticCurveTo(W * 0.24, -ENVELOPE.flapLength * 0.72, W * 0.105, -ENVELOPE.flapLength * 0.85);
  shape.quadraticCurveTo(W * 0.035, -ENVELOPE.flapLength * 0.94, 0, -ENVELOPE.flapLength);
  shape.quadraticCurveTo(-W * 0.035, -ENVELOPE.flapLength * 0.94, -W * 0.105, -ENVELOPE.flapLength * 0.85);
  shape.quadraticCurveTo(-W * 0.24, -ENVELOPE.flapLength * 0.72, -W / 2, -ENVELOPE.flapLength * 0.61);
  shape.closePath();
  return shape;
}

function leftFlapShape(sign) {
  const shape = new THREE.Shape();
  shape.moveTo(sign * W / 2, H / 2);
  shape.lineTo(sign * W / 2, -H / 2);
  shape.lineTo(0, 0.05 * H);
  shape.closePath();
  return shape;
}

function bottomFlapShape() {
  // The bottom flap reaches above the centre line and sits underneath the
  // side flaps, so no card or lining shows through the V between them.
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -H / 2);
  shape.lineTo(W / 2, -H / 2);
  shape.lineTo(W * 0.27, H * 0.13);
  shape.lineTo(-W * 0.27, H * 0.13);
  shape.closePath();
  return shape;
}

/* -----------------------------------------------------------------------
   Jagged wax-seal halves. Both halves share the same seam line so they
   fit together before the break.
   ----------------------------------------------------------------------- */
function buildSeamOffsets(seed = 99) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const steps = 26;
  const offsets = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Taper to zero at top/bottom so the halves meet the circular rim.
    offsets.push((rand() - 0.5) * 0.03 * Math.sin(t * Math.PI));
  }
  return offsets;
}

function sealDiscShape(radius) {
  const shape = new THREE.Shape();
  const steps = 80;

  for (let i = 0; i <= steps; i++) {
    const angle = (Math.PI * 2 * i) / steps;
    const wobble =
      1 + 0.024 * Math.sin(angle * 9 + 0.7) + 0.014 * Math.sin(angle * 17 - 1.1);
    const r = radius * wobble;
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function sealHalfShape(sign, radius, seamOffsets) {
  const shape = new THREE.Shape();
  const steps = 40;

  for (let i = 0; i <= steps; i++) {
    const angle = Math.PI / 2 - (Math.PI * i) / steps;
    // Slightly uneven rim: hand-pressed wax is never a perfect circle.
    const wobble =
      1 + 0.024 * Math.sin(angle * 9 + 0.7) + 0.014 * Math.sin(angle * 17 - 1.1);
    const r = radius * wobble;
    const x = sign * r * Math.cos(angle);
    const y = r * Math.sin(angle);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  // Walk back up the jagged centre seam.
  const seamSteps = seamOffsets.length - 1;
  for (let i = 1; i <= seamSteps; i++) {
    const t = i / seamSteps;
    const y = -radius + 2 * radius * t;
    shape.lineTo(seamOffsets[seamSteps - i], y);
  }
  shape.closePath();
  return shape;
}

/* -----------------------------------------------------------------------
   Materials
   ----------------------------------------------------------------------- */
function createMaterials(textures) {
  const paperFace = new THREE.MeshPhysicalMaterial({
    map: textures.paper.map,
    color: 0xf2e5d3,
    bumpMap: textures.paper.bumpMap,
    bumpScale: 0.014,
    roughnessMap: textures.paper.roughnessMap,
    roughness: 0.96,
    metalness: 0,
    sheen: 0.34,
    sheenRoughness: 0.86,
    sheenColor: new THREE.Color(0xfff4e4),
    clearcoat: 0.03,
    clearcoatRoughness: 0.9,
    envMapIntensity: 0.5,
  });

  const paperEdge = new THREE.MeshStandardMaterial({
    color: 0xd7c6b1,
    roughness: 0.97,
    metalness: 0,
    envMapIntensity: 0.3,
  });

  const linerMap = textures.liner;
  linerMap.repeat.set(1 / (W - 0.12), 1 / (H - 0.12));
  linerMap.offset.set(0.5, 0.5);

  const liner = new THREE.MeshPhysicalMaterial({
    map: linerMap,
    roughness: 0.9,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xffe9e4),
    side: THREE.DoubleSide,
    envMapIntensity: 0.45,
  });

  const flapLiningMap = textures.liner.clone();
  flapLiningMap.needsUpdate = true;
  flapLiningMap.repeat.set(1 / W, 1 / ENVELOPE.flapLength);
  flapLiningMap.offset.set(0.5, 1);

  const flapLining = new THREE.MeshPhysicalMaterial({
    map: flapLiningMap,
    roughness: 0.9,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xffe9e4),
    side: THREE.DoubleSide,
    envMapIntensity: 0.45,
  });

  const goldBorder = new THREE.MeshStandardMaterial({
    color: 0xb08a4a,
    roughness: 0.55,
    metalness: 0.35,
    envMapIntensity: 0.8,
    side: THREE.DoubleSide,
  });

  const cardFace = new THREE.MeshPhysicalMaterial({
    map: textures.card.map,
    bumpMap: textures.card.bumpMap,
    bumpScale: 0.0022,
    roughness: 0.72,
    metalness: 0,
    sheen: 0.16,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0xfff8ee),
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
    envMapIntensity: 0.5,
  });

  const cardBody = new THREE.MeshPhysicalMaterial({
    color: 0xf8f2e7,
    roughness: 0.86,
    metalness: 0,
    sheen: 0.2,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xfff7eb),
    envMapIntensity: 0.45,
  });

  const cardEdge = new THREE.MeshStandardMaterial({
    color: 0xe9ddcb,
    roughness: 0.95,
    metalness: 0,
  });

  const sealRadius = ENVELOPE.sealRadius;
  const sealRepeat = 1 / (sealRadius * 2);
  [textures.seal.map, textures.seal.bumpMap].forEach((texture) => {
    texture.repeat.set(sealRepeat, sealRepeat);
    texture.offset.set(0.5, 0.5);
    texture.needsUpdate = true;
  });

  const waxFace = new THREE.MeshPhysicalMaterial({
    map: textures.seal.map,
    bumpMap: textures.seal.bumpMap,
    bumpScale: 0.03,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    sheen: 0.18,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffc4c8),
    envMapIntensity: 0.8,
  });

  const waxEdge = new THREE.MeshPhysicalMaterial({
    color: 0x86182d,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.32,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.65,
  });

  const waxCrumb = new THREE.MeshPhysicalMaterial({
    color: 0x8e1c32,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.6,
  });

  return {
    paperFace,
    paperEdge,
    liner,
    flapLining,
    goldBorder,
    cardFace,
    cardBody,
    cardEdge,
    waxFace,
    waxEdge,
    waxCrumb,
    extraTextures: [flapLiningMap],
  };
}

/* -----------------------------------------------------------------------
   Public factory
   ----------------------------------------------------------------------- */
export function buildEnvelope({ textures }) {
  const materials = createMaterials(textures);
  const group = new THREE.Group();
  group.name = 'envelope';

  const addShadow = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  /* --- Back panel (the address side of the envelope, facing away) ---- */
  const backGeometry = extrude(roundedRectShape(W, H, 0.03), ENVELOPE.paperDepth, 0.003);
  const back = new THREE.Mesh(backGeometry, [materials.paperFace, materials.paperEdge]);
  back.position.z = ENVELOPE.layers.back;
  addShadow(back);
  group.add(back);

  /* --- Inside lining ------------------------------------------------- */
  const linerGeometry = new THREE.ShapeGeometry(
    roundedRectShape(W - 0.12, H - 0.12, 0.02),
    18
  );
  const liner = new THREE.Mesh(linerGeometry, materials.liner);
  liner.position.z = ENVELOPE.layers.liner;
  liner.receiveShadow = true;
  group.add(liner);

  /* --- Bottom flap ---------------------------------------------------- */
  const bottomGeometry = extrude(bottomFlapShape(), 0.012, 0.0022);
  const bottomFlap = new THREE.Mesh(bottomGeometry, [materials.paperFace, materials.paperEdge]);
  bottomFlap.position.z = ENVELOPE.layers.bottomFlap;
  addShadow(bottomFlap);
  group.add(bottomFlap);

  /* --- Side flaps ----------------------------------------------------- */
  [-1, 1].forEach((sign) => {
    const geometry = extrude(leftFlapShape(sign), 0.012, 0.0022);
    const flap = new THREE.Mesh(geometry, [materials.paperFace, materials.paperEdge]);
    flap.position.z = ENVELOPE.layers.sideFlap;
    addShadow(flap);
    group.add(flap);
  });

  /* --- Card ----------------------------------------------------------- */
  const cardGroup = new THREE.Group();
  cardGroup.name = 'card';
  cardGroup.position.set(0, -0.18, ENVELOPE.layers.card);

  const cardGeometry = extrude(
    roundedRectShape(ENVELOPE.cardWidth, ENVELOPE.cardHeight, 0.045),
    ENVELOPE.cardDepth,
    0.0025
  );
  const cardBody = new THREE.Mesh(cardGeometry, [materials.cardBody, materials.cardEdge]);
  cardBody.position.z = -ENVELOPE.cardDepth / 2;
  addShadow(cardBody);
  cardGroup.add(cardBody);

  const printGeometry = new THREE.PlaneGeometry(
    ENVELOPE.cardWidth - 0.08,
    ENVELOPE.cardHeight - 0.08
  );
  const print = new THREE.Mesh(printGeometry, materials.cardFace);
  // Clear the extruded body's front bevel (depth/2 + bevelThickness).
  print.position.z = ENVELOPE.cardDepth / 2 + 0.004;
  print.receiveShadow = true;
  cardGroup.add(print);

  group.add(cardGroup);

  /* --- Top flap ------------------------------------------------------- */
  const flapGroup = new THREE.Group();
  flapGroup.name = 'topFlap';
  flapGroup.position.set(0, H / 2, ENVELOPE.layers.topFlap);

  const flapGeometry = extrude(topFlapShape(), ENVELOPE.flapDepth, 0.0028);
  const flapMesh = new THREE.Mesh(flapGeometry, [materials.paperFace, materials.paperEdge]);
  addShadow(flapMesh);
  flapGroup.add(flapMesh);

  // Gold border + blush lining on the inside of the flap
  const liningGeometry = new THREE.ShapeGeometry(topFlapShape(), 28);
  const gold = new THREE.Mesh(liningGeometry, materials.goldBorder);
  gold.scale.set(0.975, 0.975, 1);
  gold.position.set(0, -0.012, -0.0016);
  flapGroup.add(gold);

  const flapLining = new THREE.Mesh(liningGeometry, materials.flapLining);
  flapLining.scale.set(0.955, 0.955, 1);
  flapLining.position.set(0, -0.026, -0.0032);
  flapLining.receiveShadow = true;
  flapGroup.add(flapLining);

  group.add(flapGroup);

  /* --- Wax seal ------------------------------------------------------- */
  const sealGroup = new THREE.Group();
  sealGroup.name = 'seal';
  sealGroup.position.set(0, -ENVELOPE.flapLength * 0.82, ENVELOPE.flapDepth + 0.001);
  sealGroup.rotation.z = -0.035;
  flapGroup.add(sealGroup);

  const seamOffsets = buildSeamOffsets();

  // Intact seal shown while closed, so no seam is visible on the face.
  const intactGeometry = extrude(
    sealDiscShape(ENVELOPE.sealRadius),
    ENVELOPE.sealDepth,
    0.005
  );
  const sealIntact = new THREE.Mesh(intactGeometry, [
    materials.waxFace,
    materials.waxEdge,
  ]);
  addShadow(sealIntact);
  sealGroup.add(sealIntact);

  // Pre-built halves, hidden until the seal breaks.
  const sealHalves = [-1, 1].map((sign) => {
    const geometry = extrude(
      sealHalfShape(sign, ENVELOPE.sealRadius, seamOffsets),
      ENVELOPE.sealDepth,
      0.005
    );
    const half = new THREE.Mesh(geometry, [materials.waxFace, materials.waxEdge]);
    half.visible = false;
    addShadow(half);
    sealGroup.add(half);
    return half;
  });

  /* --- Wax crumbs (revealed on break) --------------------------------- */
  const crumbs = [];
  for (let i = 0; i < 14; i++) {
    const geometry = new THREE.TetrahedronGeometry(0.018 + (i % 4) * 0.004, 0);
    const crumb = new THREE.Mesh(geometry, materials.waxCrumb);
    crumb.castShadow = true;
    crumb.visible = false;
    group.add(crumb);
    crumbs.push(crumb);
  }

  const extraTextures = materials.extraTextures;
  delete materials.extraTextures;

  return {
    group,
    back,
    liner,
    flapGroup,
    flapMesh,
    cardGroup,
    cardBody,
    sealGroup,
    sealIntact,
    sealHalves,
    crumbs,
    materials,
    extraTextures,
  };
}
