import * as THREE from 'three';

function makeTube(p1, p2, radius, material, radialSegments = 10) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(v1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

function buildWheel(radius, tireWidth, rimDepth, spokeCount, tireMat, rimMat, hubMat, rotorMat) {
  const group = new THREE.Group();

  // Outer rubber tire
  const tireGeo = new THREE.TorusGeometry(radius - tireWidth * 0.45, tireWidth * 0.5, 10, 26);
  tireGeo.rotateY(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  // Knobby tire lugs for realistic tread silhouette
  const knobGeo = new THREE.BoxGeometry(tireWidth * 0.86, 0.024, 0.032);
  const knobCount = 20;
  for (let i = 0; i < knobCount; i++) {
    const a = (i / knobCount) * Math.PI * 2;
    const knob = new THREE.Mesh(knobGeo, tireMat);
    knob.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius);
    knob.rotation.x = -a;
    group.add(knob);
  }

  // Rim
  const rimGeo = new THREE.TorusGeometry(radius - tireWidth * 0.85 - rimDepth * 0.3, rimDepth * 0.48, 8, 26);
  rimGeo.rotateY(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  group.add(rim);

  // Hub
  const hubGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.11, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, hubMat);
  group.add(hub);

  // Brake disc rotor (left side)
  const rotorGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.008, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.x = -0.048;
  group.add(rotor);

  // Spokes
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const spokeGeo = new THREE.CylinderGeometry(0.0035, 0.0035, (radius - tireWidth * 0.9) * 1.9, 4);
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.x = (i / spokeCount) * Math.PI;
    group.add(spoke);
  }

  return group;
}

export class BikeModel {
  constructor(bikeConfig, primaryColor, options = {}) {
    this.config = bikeConfig;
    this.castShadow = options.castShadow !== false;
    this.root = new THREE.Group();
    this.chassisGroup = new THREE.Group();
    this.steerGroup = new THREE.Group();
    this.frontLowerGroup = new THREE.Group();
    this.rearSwingarmGroup = new THREE.Group();
    this.crankGroup = new THREE.Group();
    this.headlight = null;
    this.headlightCone = null;

    this.wheelRadius = 0.36;
    this.crankPivot = new THREE.Vector3(0, 0.35, 0.08);
    this.leftGripLocal = new THREE.Vector3(-0.35, 1.03, -0.42);
    this.rightGripLocal = new THREE.Vector3(0.35, 1.03, -0.42);
    this.saddleLocal = new THREE.Vector3(0, 0.88, 0.28);

    this.build(primaryColor || bikeConfig.defaultColor);
    if (!this.castShadow) {
      this.root.traverse((o) => {
        if (o.isMesh) o.castShadow = false;
      });
    }
  }

  setColor(hexColor) {
    if (this.paintMat) {
      this.paintMat.color.set(hexColor);
    }
  }

  build(primaryColor) {
    const style = this.config.frameStyle;

    this.paintMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      metalness: 0.45,
      roughness: 0.28
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.35
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.28,
      roughness: 0.42
    });
    const stanchionColor =
      style === 'enduro' ? 0xeab308 : style === 'aero_freeride' ? 0x334155 : 0xd1d5db;
    const stanchionMat = new THREE.MeshStandardMaterial({
      color: stanchionColor,
      metalness: 0.88,
      roughness: 0.16
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x171717,
      roughness: 0.88,
      metalness: 0.05
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: style === 'aero_freeride' ? 0x1e293b : 0x0f172a,
      metalness: 0.65,
      roughness: 0.3
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.2
    });
    const saddleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const springMat = new THREE.MeshStandardMaterial({
      color: style === 'dual_crown' ? 0xef4444 : 0xf97316,
      metalness: 0.5,
      roughness: 0.3
    });

    const tireWidth = style === 'dual_crown' ? 0.095 : style === 'enduro' ? 0.082 : 0.075;
    const rimDepth = style === 'aero_freeride' ? 0.048 : 0.028;
    const spokes = style === 'aero_freeride' ? 6 : 9;

    // 1. Rear Swingarm + Rear Wheel (pivots around BB/main pivot at z=0.14, y=0.39)
    this.rearSwingarmGroup.position.set(0, 0.39, 0.14);
    this.rearWheel = buildWheel(
      this.wheelRadius,
      tireWidth,
      rimDepth,
      spokes,
      tireMat,
      rimMat,
      darkMetalMat,
      rotorMat
    );
    // Relative to swingarm pivot (0, 0.39, 0.14) -> rear axle world local (0, 0.36, 0.62)
    this.rearWheel.position.set(0, -0.03, 0.48);
    this.rearSwingarmGroup.add(this.rearWheel);

    // Chainstays & seatstays
    this.rearSwingarmGroup.add(makeTube([-0.06, -0.03, 0], [-0.07, -0.03, 0.48], 0.018, carbonMat));
    this.rearSwingarmGroup.add(makeTube([0.06, -0.03, 0], [0.07, -0.03, 0.48], 0.018, carbonMat));
    this.rearSwingarmGroup.add(makeTube([-0.05, 0.24, 0.04], [-0.07, -0.03, 0.48], 0.016, this.paintMat));
    this.rearSwingarmGroup.add(makeTube([0.05, 0.24, 0.04], [0.07, -0.03, 0.48], 0.016, this.paintMat));
    this.chassisGroup.add(this.rearSwingarmGroup);

    // 2. Main Frame (distinct silhouette per bike!)
    if (style === 'dual_crown') {
      // Heavy DH gusseted frame + twin-tube downtube + coil shock
      this.chassisGroup.add(makeTube([0, 0.36, 0.08], [0, 0.78, -0.40], 0.038, this.paintMat)); // downtube
      this.chassisGroup.add(makeTube([0, 0.72, 0.20], [0, 0.86, -0.42], 0.030, this.paintMat)); // top tube
      this.chassisGroup.add(makeTube([0, 0.35, 0.08], [0, 0.76, 0.22], 0.028, darkMetalMat)); // seat tube
      this.chassisGroup.add(makeTube([0, 0.87, -0.42], [0, 0.74, -0.39], 0.034, darkMetalMat)); // head tube
      // Heavy linkage + coil shock
      this.chassisGroup.add(makeTube([0, 0.45, 0.09], [0, 0.65, 0.20], 0.032, springMat));
      this.chassisGroup.add(makeTube([0, 0.64, 0.14], [0, 0.65, 0.26], 0.024, darkMetalMat));
    } else if (style === 'enduro') {
      // Crisp angular Enduro diamond frame with horizontal air shock
      this.chassisGroup.add(makeTube([0, 0.35, 0.08], [0, 0.77, -0.40], 0.031, this.paintMat));
      this.chassisGroup.add(makeTube([0, 0.76, 0.21], [0, 0.88, -0.43], 0.026, this.paintMat));
      this.chassisGroup.add(makeTube([0, 0.35, 0.08], [0, 0.79, 0.23], 0.026, this.paintMat));
      this.chassisGroup.add(makeTube([0, 0.89, -0.43], [0, 0.75, -0.39], 0.030, carbonMat));
      // Air shock under top tube
      this.chassisGroup.add(makeTube([0, 0.74, -0.10], [0, 0.68, 0.20], 0.026, stanchionMat));
      this.chassisGroup.add(makeTube([0, 0.68, 0.18], [0, 0.63, 0.25], 0.018, springMat));
    } else {
      // Extreme Rider: sculpted aero monocoque curved spine + sharp silhouette
      this.chassisGroup.add(makeTube([0, 0.36, 0.08], [0, 0.85, -0.43], 0.042, this.paintMat));
      this.chassisGroup.add(makeTube([0, 0.68, 0.22], [0, 0.89, -0.44], 0.028, carbonMat));
      this.chassisGroup.add(makeTube([0, 0.36, 0.08], [0, 0.74, 0.24], 0.024, carbonMat));
      this.chassisGroup.add(makeTube([0, 0.90, -0.44], [0, 0.76, -0.40], 0.031, this.paintMat));
      this.chassisGroup.add(makeTube([0, 0.56, 0.05], [0, 0.66, 0.23], 0.022, springMat));
    }

    // Seatpost & Saddle
    this.chassisGroup.add(makeTube([0, 0.74, 0.22], [0, 0.87, 0.27], 0.017, carbonMat));
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.27), saddleMat);
    saddle.position.set(0, 0.89, 0.28);
    saddle.rotation.x = 0.08;
    saddle.castShadow = true;
    this.chassisGroup.add(saddle);

    // 3. Crankset & Pedals
    this.crankGroup.position.copy(this.crankPivot);
    const chainring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.012, 16),
      darkMetalMat
    );
    chainring.rotation.z = Math.PI / 2;
    chainring.position.x = 0.05;
    this.crankGroup.add(chainring);

    // Left crank + pedal (down-back) & Right crank + pedal (up-front)
    this.leftPedalPivot = new THREE.Group();
    this.leftPedalPivot.position.set(-0.12, 0, -0.17);
    const lPedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.10), darkMetalMat);
    this.leftPedalPivot.add(lPedal);
    this.crankGroup.add(this.leftPedalPivot);
    this.crankGroup.add(makeTube([-0.06, 0, 0], [-0.09, 0, -0.17], 0.013, darkMetalMat));

    this.rightPedalPivot = new THREE.Group();
    this.rightPedalPivot.position.set(0.12, 0, 0.17);
    const rPedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.10), darkMetalMat);
    this.rightPedalPivot.add(rPedal);
    this.crankGroup.add(this.rightPedalPivot);
    this.crankGroup.add(makeTube([0.06, 0, 0], [0.09, 0, 0.17], 0.013, darkMetalMat));
    this.chassisGroup.add(this.crankGroup);

    // 4. Front Steering & Fork Assembly (pivots at headtube top)
    // Head tube axis runs from (0, 0.88, -0.43) down to front axle (0, 0.36, -0.64)
    this.steerGroup.position.set(0, 0.88, -0.43);
    const forkVec = new THREE.Vector3(0, 0.36 - 0.88, -0.64 - -0.43);
    const forkLen = forkVec.length(); // ~0.56m
    const forkAngle = Math.atan2(-forkVec.z, -forkVec.y); // rake angle ~22 deg

    const forkPivot = new THREE.Group();
    forkPivot.rotation.x = -forkAngle; // local -Y points down along fork toward axle!

    // Upper crowns + stanchions
    const upperCrownY = style === 'dual_crown' ? 0.06 : -0.08;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.026, 0.055), darkMetalMat);
    crown.position.set(0, -0.12, 0);
    forkPivot.add(crown);
    if (style === 'dual_crown') {
      const topCrown = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.055), darkMetalMat);
      topCrown.position.set(0, 0.05, 0);
      forkPivot.add(topCrown);
    }

    // Upper stanchions
    forkPivot.add(makeTube([-0.068, upperCrownY, 0], [-0.068, -0.34, 0], 0.018, stanchionMat));
    forkPivot.add(makeTube([0.068, upperCrownY, 0], [0.068, -0.34, 0], 0.018, stanchionMat));

    // Lower slider group (moves along local Y during suspension compression!)
    this.frontLowerGroup = new THREE.Group();
    this.frontLowerGroup.add(makeTube([-0.068, -0.25, 0], [-0.068, -forkLen, 0], 0.023, style === 'dual_crown' ? carbonMat : this.paintMat));
    this.frontLowerGroup.add(makeTube([0.068, -0.25, 0], [0.068, -forkLen, 0], 0.023, style === 'dual_crown' ? carbonMat : this.paintMat));
    // Fork brace arch
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.03), carbonMat);
    brace.position.set(0, -0.26, 0.015);
    this.frontLowerGroup.add(brace);

    // Front wheel centered at bottom of fork
    this.frontWheel = buildWheel(
      this.wheelRadius,
      tireWidth,
      rimDepth,
      spokes,
      tireMat,
      rimMat,
      darkMetalMat,
      rotorMat
    );
    this.frontWheel.position.set(0, -forkLen, 0);
    this.frontWheel.rotation.x = forkAngle;
    this.frontLowerGroup.add(this.frontWheel);

    forkPivot.add(this.frontLowerGroup);
    this.steerGroup.add(forkPivot);

    // Stem + Wide Downhill Handlebars + Grips
    this.steerGroup.add(makeTube([0, 0.06, 0], [0, 0.11, -0.04], 0.020, darkMetalMat));
    const barHalf = style === 'dual_crown' ? 0.38 : 0.35;
    this.leftGripLocal.set(-barHalf + 0.04, 1.01, -0.43);
    this.rightGripLocal.set(barHalf - 0.04, 1.01, -0.43);
    this.steerGroup.add(makeTube([-barHalf + 0.12, 0.11, -0.03], [barHalf - 0.12, 0.11, -0.03], 0.015, carbonMat));
    this.steerGroup.add(makeTube([-barHalf + 0.12, 0.11, -0.03], [-barHalf, 0.13, 0.01], 0.014, carbonMat));
    this.steerGroup.add(makeTube([barHalf - 0.12, 0.11, -0.03], [barHalf, 0.13, 0.01], 0.014, carbonMat));

    const gripMat = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.8 });
    this.steerGroup.add(makeTube([-barHalf, 0.13, 0.01], [-barHalf + 0.11, 0.115, -0.02], 0.019, gripMat));
    this.steerGroup.add(makeTube([barHalf, 0.13, 0.01], [barHalf - 0.11, 0.115, -0.02], 0.019, gripMat));

    // Compact front number plate / headlamp housing
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.15, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    plate.position.set(0, 0.02, -0.055);
    plate.rotation.x = -0.25;
    this.steerGroup.add(plate);

    // Optional headlight for Dark Forest cinematic lighting
    const lampLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.04, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdbeafe, emissiveIntensity: 0 })
    );
    lampLens.rotation.x = Math.PI / 2;
    lampLens.position.set(0, 0.10, -0.075);
    this.steerGroup.add(lampLens);
    this.lampMat = lampLens.material;

    this.chassisGroup.add(this.steerGroup);
    this.root.add(this.chassisGroup);
  }

  enableHeadlight(enabled) {
    if (this.lampMat) {
      this.lampMat.emissiveIntensity = enabled ? 2.5 : 0;
    }
    if (enabled && !this.headlight) {
      this.headlight = new THREE.SpotLight(0xe0f2fe, 55, 65, Math.PI * 0.22, 0.5, 1.4);
      this.headlight.position.set(0, 1.0, -0.55);
      const target = new THREE.Object3D();
      target.position.set(0, 0.1, -18);
      this.steerGroup.add(target);
      this.headlight.target = target;
      this.steerGroup.add(this.headlight);
    }
    if (this.headlight) {
      this.headlight.visible = enabled;
    }
  }

  updateVisuals({ wheelSpin, steerAngle, frontComp, rearComp, crankAngle }) {
    const travel = this.config.physics.suspensionTravel;
    const frontDrop = frontComp * travel * 0.72;
    const rearDrop = rearComp * travel * 0.72;

    // Spin wheels
    this.frontWheel.rotation.x = -wheelSpin + 0.38;
    this.rearWheel.rotation.x = -wheelSpin;

    // Steer handlebars
    this.steerGroup.rotation.y = steerAngle;

    // Animate front fork slider and chassis compression
    this.frontLowerGroup.position.y = frontDrop;
    this.chassisGroup.position.y = -(frontDrop + rearDrop) * 0.45;
    this.chassisGroup.rotation.x = (rearDrop - frontDrop) * 0.32;
    this.rearSwingarmGroup.rotation.x = -rearDrop * 0.75;

    // Animate cranks & keep pedals horizontal
    this.crankGroup.rotation.x = -crankAngle;
    this.leftPedalPivot.rotation.x = crankAngle;
    this.rightPedalPivot.rotation.x = crankAngle;
  }

  /**
   * Returns exact world-relative (in bike root space) pedal positions for rider IK!
   */
  getPedalPoints(crankAngle) {
    const r = 0.17;
    const cy = this.crankPivot.y + this.chassisGroup.position.y;
    const cz = this.crankPivot.z;
    const lAngle = -crankAngle + Math.PI;
    const rAngle = -crankAngle;
    return {
      left: new THREE.Vector3(-0.13, cy + Math.sin(lAngle) * r + 0.04, cz + Math.cos(lAngle) * r),
      right: new THREE.Vector3(0.13, cy + Math.sin(rAngle) * r + 0.04, cz + Math.cos(rAngle) * r),
      leftGrip: this.leftGripLocal.clone().add(new THREE.Vector3(0, this.chassisGroup.position.y, 0)),
      rightGrip: this.rightGripLocal.clone().add(new THREE.Vector3(0, this.chassisGroup.position.y, 0))
    };
  }
}
