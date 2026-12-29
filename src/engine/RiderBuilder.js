import * as THREE from 'three';
import { getCharacterPreset } from '../data/customization.js';
import { createJerseyNumberTexture } from './Textures.js';

function solveTwoBoneLimb(rootPos, targetPos, len1, len2, poleDir, upperGroup, lowerGroup) {
  const toTarget = new THREE.Vector3().subVectors(targetPos, rootPos);
  const maxReach = (len1 + len2) * 0.992;
  const minReach = Math.abs(len1 - len2) + 0.04;
  const dist = Math.max(minReach, Math.min(maxReach, toTarget.length()));
  const dir = toTarget.clone().normalize();

  const cosA = Math.max(-1, Math.min(1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist)));
  const angleA = Math.acos(cosA);

  const bendAxis = new THREE.Vector3().crossVectors(dir, poleDir);
  if (bendAxis.lengthSq() < 1e-5) bendAxis.set(1, 0, 0);
  bendAxis.normalize();
  const ortho = new THREE.Vector3().crossVectors(bendAxis, dir).normalize();

  const jointPos = rootPos
    .clone()
    .addScaledVector(dir, Math.cos(angleA) * len1)
    .addScaledVector(ortho, Math.sin(angleA) * len1);

  const upperDir = new THREE.Vector3().subVectors(jointPos, rootPos).normalize();
  const lowerDir = new THREE.Vector3().subVectors(targetPos, jointPos).normalize();

  upperGroup.position.copy(rootPos);
  upperGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), upperDir);

  lowerGroup.position.set(0, -len1, 0);
  const invUpper = upperGroup.quaternion.clone().invert();
  const lowerDirLocal = lowerDir.clone().applyQuaternion(invUpper).normalize();
  lowerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), lowerDirLocal);
}

export class RiderModel {
  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);
    this.config = null;
  }

  rebuild(charCfg, gearCfg) {
    this.config = { char: { ...charCfg }, gear: { ...gearCfg } };
    while (this.bodyGroup.children.length > 0) {
      this.bodyGroup.remove(this.bodyGroup.children[0]);
    }

    const preset = getCharacterPreset(charCfg.presetId);
    const isFemale = preset.gender === 'female';
    const raceNumber = charCfg.raceNumber || preset.defaultNumber || '07';

    const skinMat = new THREE.MeshStandardMaterial({ color: charCfg.skinColor, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: charCfg.hairColor, roughness: 0.78 });
    const suitTex = createJerseyNumberTexture(raceNumber, gearCfg.suitColor, '#0f172a');
    const suitMat = new THREE.MeshStandardMaterial({
      color: gearCfg.suitColor,
      roughness: 0.52
    });
    const backPlateMat = new THREE.MeshStandardMaterial({
      map: suitTex,
      roughness: 0.45
    });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x181f2a, roughness: 0.35, metalness: 0.38 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: gearCfg.pantsColor, roughness: 0.72 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: gearCfg.glovesColor, roughness: 0.55 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: gearCfg.shoesColor, roughness: 0.55 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const gripRubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: gearCfg.helmetColor,
      roughness: 0.22,
      metalness: 0.42
    });
    const goggleColor = gearCfg.goggleColor || '#0ea5e9';
    const visorMat = new THREE.MeshStandardMaterial({
      color: goggleColor,
      roughness: 0.08,
      metalness: 0.92
    });

    const shoulderHalf = isFemale ? 0.175 : 0.205;
    const torsoWidth = isFemale ? 0.28 : 0.33;
    const waistWidth = isFemale ? 0.22 : 0.26;
    const hipHalf = isFemale ? 0.105 : 0.095;

    // Pelvis + Waist Belt
    this.pelvisGroup = new THREE.Group();
    this.pelvisGroup.position.set(0, 0.92, 0);
    const pelvisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(waistWidth * 0.46, waistWidth * 0.50, 0.16, 12),
      pantsMat
    );
    pelvisMesh.scale.z = 0.74;
    pelvisMesh.castShadow = true;
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(waistWidth * 0.47, waistWidth * 0.47, 0.04, 12),
      armorMat
    );
    belt.scale.z = 0.76;
    belt.position.y = 0.06;
    this.pelvisGroup.add(pelvisMesh, belt);

    // Torso
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.07, 0);

    const torsoGeo = new THREE.CylinderGeometry(torsoWidth * 0.54, waistWidth * 0.46, 0.44, 12);
    const torsoMesh = new THREE.Mesh(torsoGeo, suitMat);
    torsoMesh.position.y = 0.22;
    torsoMesh.scale.z = 0.66;
    torsoMesh.castShadow = true;
    this.torsoGroup.add(torsoMesh);

    // Back Race Number Plate (always crisp & legible in 3rd person!)
    const backNumPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.24), backPlateMat);
    backNumPlane.position.set(0, 0.24, 0.115);
    backNumPlane.rotation.x = -0.08;
    this.torsoGroup.add(backNumPlane);

    // Outfit styling: Racing Suit vs Baggy MTB Jersey
    if (gearCfg.outfitStyle === 'racing_suit') {
      const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth * 0.86, 0.23, 0.21), armorMat);
      chestArmor.position.set(0, 0.30, -0.02);
      chestArmor.castShadow = true;
      this.torsoGroup.add(chestArmor);
    } else {
      // Raglan athletic collar & chest stripe typical of DH MTB jerseys
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 14), armorMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.43, -0.01);
      const chestStripe = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoWidth * 0.545, torsoWidth * 0.52, 0.09, 12),
        armorMat
      );
      chestStripe.position.y = 0.30;
      chestStripe.scale.z = 0.67;
      this.torsoGroup.add(collar, chestStripe);
    }

    // Pro Downhill Neck Brace (Leatt style)
    if (gearCfg.neckBrace !== false) {
      const brace = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 8, 16), armorMat);
      brace.rotation.x = Math.PI / 2 + 0.15;
      brace.position.set(0, 0.445, 0.0);
      const braceTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.09), helmetMat);
      braceTail.position.set(0, 0.44, 0.08);
      this.torsoGroup.add(brace, braceTail);
    }

    // Back Gear: Hydration Backpack (Tas Hydropack DH) or Armored Spine Guard
    if (gearCfg.backGear === 'hydropack') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.30, 0.085), armorMat);
      pack.position.set(0, 0.25, 0.14);
      pack.castShadow = true;
      const packAccent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.02), helmetMat);
      packAccent.position.set(0, 0.29, 0.185);
      // Shoulder straps & hydration tube
      const lStrap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.18), armorMat);
      lStrap.position.set(-0.08, 0.29, 0.02);
      const rStrap = lStrap.clone();
      rStrap.position.x = 0.08;
      this.torsoGroup.add(pack, packAccent, lStrap, rStrap);
    } else if (gearCfg.backGear === 'armor') {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.065), armorMat);
      spine.position.set(0, 0.25, 0.125);
      this.torsoGroup.add(spine);
    }

    // Neck & Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.46, 0);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.10, 8), skinMat);
    neck.position.y = 0.04;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 14), skinMat);
    head.position.y = 0.155;
    head.scale.set(0.92, 1.05, 0.98);
    head.castShadow = true;
    this.headGroup.add(head);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), eyeMat);
    lEye.position.set(-0.036, 0.165, -0.096);
    const rEye = lEye.clone();
    rEye.position.x = 0.036;
    this.headGroup.add(lEye, rEye);

    this._buildHair(charCfg.hairStyle, hairMat);
    this._buildHelmet(gearCfg.helmetStyle, helmetMat, armorMat, visorMat);

    this.torsoGroup.add(this.headGroup);
    this.pelvisGroup.add(this.torsoGroup);
    this.bodyGroup.add(this.pelvisGroup);

    // Arms with Armored Elbow Pads & Knuckle Gloves
    const armThick = isFemale ? 0.043 : 0.051;
    const upperArmGeo = new THREE.CylinderGeometry(armThick, armThick * 0.85, 0.27, 10);
    upperArmGeo.translate(0, -0.135, 0);
    const foreArmGeo = new THREE.CylinderGeometry(armThick * 0.82, armThick * 0.68, 0.25, 10);
    foreArmGeo.translate(0, -0.125, 0);

    const foreMat = gearCfg.outfitStyle === 'mtb_jersey' ? suitMat : armorMat;

    const makeArm = () => {
      const upper = new THREE.Group();
      const upperMesh = new THREE.Mesh(upperArmGeo, suitMat);
      upperMesh.castShadow = true;
      upper.add(upperMesh);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(armThick * 1.24, 8, 8), armorMat);
      upper.add(shoulderCap);

      const lower = new THREE.Group();
      const lowerMesh = new THREE.Mesh(foreArmGeo, foreMat);
      lowerMesh.castShadow = true;
      lower.add(lowerMesh);

      // Hard-shell Elbow Pad
      const elbowPad = new THREE.Mesh(new THREE.BoxGeometry(armThick * 2.1, 0.09, armThick * 2.1), armorMat);
      elbowPad.position.set(0, -0.02, 0.02);
      lower.add(elbowPad);

      const glove = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.072), gloveMat);
      glove.position.y = -0.26;
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.04), armorMat);
      knuckle.position.set(0, -0.24, -0.02);
      lower.add(glove, knuckle);

      upper.add(lower);
      this.bodyGroup.add(upper);
      return { upper, lower };
    };

    this.leftArm = makeArm();
    this.rightArm = makeArm();

    // Legs: Baggy DH Shorts + Knee-Shin Guards + Chunky Skate/MTB Flat Shoes
    const thighThick = isFemale ? 0.074 : 0.082;
    const thighGeo = new THREE.CylinderGeometry(thighThick * 1.08, thighThick * 0.94, 0.41, 10);
    thighGeo.translate(0, -0.205, 0);
    const shinGeo = new THREE.CylinderGeometry(thighThick * 0.72, thighThick * 0.54, 0.40, 10);
    shinGeo.translate(0, -0.20, 0);

    const makeLeg = (side) => {
      const upper = new THREE.Group();
      const thighMesh = new THREE.Mesh(thighGeo, pantsMat);
      thighMesh.castShadow = true;
      upper.add(thighMesh);

      // Racing stripe along thigh
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.06), helmetMat);
      stripe.position.set(side * (thighThick * 0.92), -0.18, 0);
      upper.add(stripe);

      const lower = new THREE.Group();
      const shinMesh = new THREE.Mesh(shinGeo, pantsMat);
      shinMesh.castShadow = true;
      lower.add(shinMesh);

      // Extended DH Knee-Shin Hard Armor
      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.17, 0.085), armorMat);
      kneePad.position.set(0, -0.05, -0.042);
      lower.add(kneePad);

      // Five-Ten / Vans style MTB Flat Shoe (upper + white skate midsole + black grippy tread)
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.40, -0.03);
      const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.065, 0.215), shoeMat);
      shoeUpper.castShadow = true;
      const midSole = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.02, 0.222), soleMat);
      midSole.position.y = -0.036;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.014, 0.224), gripRubberMat);
      tread.position.y = -0.05;
      shoeGroup.add(shoeUpper, midSole, tread);
      lower.add(shoeGroup);

      upper.add(lower);
      this.bodyGroup.add(upper);
      return { upper, lower };
    };

    this.leftLeg = makeLeg(-1);
    this.rightLeg = makeLeg(1);

    this.metrics = { shoulderHalf, hipHalf };
  }

  _buildHair(style, hairMat) {
    const hairGroup = new THREE.Group();
    if (style === 'short') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.165, 0.01);
      hairGroup.add(cap);
    } else if (style === 'spiky') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.165, 0.01);
      hairGroup.add(cap);
      const spikeGeo = new THREE.ConeGeometry(0.028, 0.075, 6);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(spikeGeo, hairMat);
        sp.position.set(i % 2 === 0 ? -0.025 : 0.025, 0.26, -0.05 + i * 0.022);
        sp.rotation.x = -0.35;
        hairGroup.add(sp);
      }
    } else if (style === 'ponytail') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      cap.position.set(0, 0.165, 0.015);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.25, 8), hairMat);
      tail.position.set(0, 0.09, 0.145);
      tail.rotation.x = Math.PI * 0.78;
      hairGroup.add(cap, tail);
    } else if (style === 'long_braid') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      cap.position.set(0, 0.165, 0.015);
      const backFlow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.24, 8), hairMat);
      backFlow.position.set(0, 0.05, 0.095);
      backFlow.rotation.x = 0.28;
      hairGroup.add(cap, backFlow);
    } else {
      const puffGeo = new THREE.SphereGeometry(0.048, 8, 8);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const p = new THREE.Mesh(puffGeo, hairMat);
        p.position.set(Math.sin(a) * 0.085, 0.19 + (i % 2) * 0.03, Math.cos(a) * 0.07 + 0.02);
        hairGroup.add(p);
      }
    }
    this.headGroup.add(hairGroup);
  }

  _buildHelmet(style, helmetMat, trimMat, visorMat) {
    const hGroup = new THREE.Group();
    if (style === 'full_face') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 14), helmetMat);
      shell.position.set(0, 0.175, 0.008);
      shell.scale.set(1.0, 1.02, 1.14);
      shell.castShadow = true;
      hGroup.add(shell);

      const chin = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.076, 0.125), helmetMat);
      chin.position.set(0, 0.098, -0.10);
      const chinVent = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.038, 0.03), trimMat);
      chinVent.position.set(0, 0.095, -0.16);
      hGroup.add(chin, chinVent);

      const peak = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.018, 0.13), trimMat);
      peak.position.set(0, 0.242, -0.122);
      peak.rotation.x = 0.22;
      hGroup.add(peak);

      // Goggles + elastic strap wrapping around the back of helmet!
      const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.064, 0.06), visorMat);
      goggles.position.set(0, 0.172, -0.112);
      const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.014, 6, 20), trimMat);
      goggleStrap.rotation.x = Math.PI / 2;
      goggleStrap.position.set(0, 0.172, 0.01);
      goggleStrap.scale.set(1.0, 1.12, 1.0);
      hGroup.add(goggles, goggleStrap);
    } else if (style === 'mtb_helmet') {
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.136, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        helmetMat
      );
      shell.position.set(0, 0.175, 0.008);
      shell.scale.set(1.0, 0.96, 1.12);
      shell.castShadow = true;
      hGroup.add(shell);

      const peak = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.016, 0.10), trimMat);
      peak.position.set(0, 0.225, -0.115);
      peak.rotation.x = 0.16;
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.038, 0.042), visorMat);
      shades.position.set(0, 0.168, -0.102);
      hGroup.add(peak, shades);
    } else {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 14), helmetMat);
      shell.position.set(0, 0.178, 0.012);
      shell.scale.set(0.98, 1.0, 1.26);
      shell.castShadow = true;
      hGroup.add(shell);

      const aeroTail = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.20, 6), helmetMat);
      aeroTail.position.set(0, 0.19, 0.17);
      aeroTail.rotation.x = Math.PI * 0.56;
      const chin = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.068, 0.125), trimMat);
      chin.position.set(0, 0.104, -0.102);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.078, 0.068), visorMat);
      shield.position.set(0, 0.172, -0.116);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 6, 20), trimMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.174, 0.015);
      strap.scale.set(0.98, 1.22, 1.0);
      hGroup.add(aeroTail, chin, shield, strap);
    }
    this.headGroup.add(hGroup);
  }

  updateStanding(time) {
    const breath = Math.sin(time * 2.1) * 0.012;
    const sway = Math.sin(time * 1.1) * 0.02;

    this.bodyGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);

    this.pelvisGroup.position.set(sway, 0.87 + breath * 0.4, 0);
    this.pelvisGroup.rotation.set(0, 0.14, -sway * 0.4);
    this.torsoGroup.rotation.set(0.03 + breath, -0.08, 0);
    this.headGroup.rotation.set(-0.04, Math.sin(time * 0.65) * 0.14, 0);

    const { shoulderHalf, hipHalf } = this.metrics;
    const lShoulder = new THREE.Vector3(-shoulderHalf, 1.32, 0.01);
    const rShoulder = new THREE.Vector3(shoulderHalf, 1.32, -0.02);
    const lHip = new THREE.Vector3(-hipHalf, 0.86, 0);
    const rHip = new THREE.Vector3(hipHalf, 0.86, 0);

    const lHand = new THREE.Vector3(-shoulderHalf - 0.07, 0.85 + breath, -0.05);
    const rHand = new THREE.Vector3(shoulderHalf + 0.09, 0.89 + breath, -0.14);
    const lFoot = new THREE.Vector3(-0.16, 0.08, 0.04);
    const rFoot = new THREE.Vector3(0.17, 0.08, -0.07);

    solveTwoBoneLimb(lShoulder, lHand, 0.27, 0.25, new THREE.Vector3(-0.4, -0.2, 1), this.leftArm.upper, this.leftArm.lower);
    solveTwoBoneLimb(rShoulder, rHand, 0.27, 0.25, new THREE.Vector3(0.4, -0.2, 1), this.rightArm.upper, this.rightArm.lower);
    solveTwoBoneLimb(lHip, lFoot, 0.41, 0.40, new THREE.Vector3(-0.2, 0.1, -1), this.leftLeg.upper, this.leftLeg.lower);
    solveTwoBoneLimb(rHip, rFoot, 0.41, 0.40, new THREE.Vector3(0.2, 0.1, -1), this.rightLeg.upper, this.rightLeg.lower);
  }

  updateRiding(bikeModel, state) {
    const {
      crankAngle,
      steerAngle,
      leanAngle,
      slopeAngle,
      frontComp,
      rearComp,
      wheelieAmount,
      activeTrick,
      trickProgress,
      pedaling
    } = state;

    const pts = bikeModel.getPedalPoints(crankAngle);
    const crouch = (frontComp + rearComp) * 0.09 + (pedaling ? 0.02 : 0.09);
    const downhillLean = Math.max(0, Math.min(0.26, -slopeAngle * 0.8));

    this.bodyGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);

    const hipZ = 0.27 + downhillLean * 0.32 + wheelieAmount * 0.18 - (pedaling ? 0.07 : 0);
    const hipY = 1.02 - crouch + (pedaling ? Math.sin(crankAngle * 2) * 0.015 : 0);
    const hipX = -leanAngle * 0.18;

    this.pelvisGroup.position.set(hipX, hipY, hipZ);
    this.pelvisGroup.rotation.set(-0.18 + wheelieAmount * 0.26, 0, leanAngle * 0.24);

    const torsoForward = 0.45 + downhillLean * 0.22 + (pedaling ? 0.08 : 0) - wheelieAmount * 0.34;
    this.torsoGroup.rotation.set(-torsoForward, steerAngle * 0.25, -leanAngle * 0.14);
    this.headGroup.rotation.set(torsoForward + 0.18, -steerAngle * 0.2, leanAngle * 0.16);

    const { shoulderHalf, hipHalf } = this.metrics;
    const totalPitch = torsoForward + 0.18 - wheelieAmount * 0.26;
    const shoulderY = hipY + Math.cos(totalPitch) * 0.43;
    const shoulderZ = hipZ - Math.sin(totalPitch) * 0.43;

    const lShoulder = new THREE.Vector3(hipX - shoulderHalf, shoulderY, shoulderZ);
    const rShoulder = new THREE.Vector3(hipX + shoulderHalf, shoulderY, shoulderZ);
    const lHip = new THREE.Vector3(hipX - hipHalf, hipY - 0.04, hipZ);
    const rHip = new THREE.Vector3(hipX + hipHalf, hipY - 0.04, hipZ);

    let lHandTarget = pts.leftGrip.clone();
    let rHandTarget = pts.rightGrip.clone();
    let lFootTarget = pts.left.clone();
    let rFootTarget = pts.right.clone();

    // Rotate grips with handlebars + Barspin trick support!
    const barSpinRot = activeTrick === 'BARSPIN' ? trickProgress * Math.PI * 2 : 0;
    const effSteer = steerAngle + barSpinRot;
    const cosS = Math.cos(effSteer);
    const sinS = Math.sin(effSteer);
    const rotGrip = (p) => {
      const rx = p.x * cosS + (p.z + 0.43) * sinS;
      const rz = -p.x * sinS + (p.z + 0.43) * cosS - 0.43;
      return new THREE.Vector3(rx, p.y, rz);
    };
    lHandTarget = rotGrip(lHandTarget);
    rHandTarget = rotGrip(rHandTarget);

    if (activeTrick) {
      const ease = Math.sin(trickProgress * Math.PI);
      if (activeTrick === 'NO-HANDER') {
        lHandTarget.lerp(new THREE.Vector3(-0.72, shoulderY + 0.18, shoulderZ - 0.14), ease);
        rHandTarget.lerp(new THREE.Vector3(0.72, shoulderY + 0.18, shoulderZ - 0.14), ease);
      } else if (activeTrick === 'BARSPIN') {
        // Release hands slightly while bars spin 360!
        lHandTarget = pts.leftGrip.clone().add(new THREE.Vector3(-0.15 * ease, 0.14 * ease, 0.08 * ease));
        rHandTarget = pts.rightGrip.clone().add(new THREE.Vector3(0.15 * ease, 0.14 * ease, 0.08 * ease));
      } else if (activeTrick === 'ONE-HANDER NAC') {
        rHandTarget.lerp(new THREE.Vector3(0.55, shoulderY + 0.45, shoulderZ - 0.08), ease);
        rFootTarget.lerp(new THREE.Vector3(-0.38, hipY - 0.15, hipZ + 0.48), ease);
      } else if (activeTrick === 'SUPERMAN') {
        this.pelvisGroup.position.lerp(new THREE.Vector3(0, 1.25, 0.72), ease);
        lFootTarget.lerp(new THREE.Vector3(-0.18, 1.15, 1.48), ease);
        rFootTarget.lerp(new THREE.Vector3(0.18, 1.15, 1.48), ease);
        lHip.lerp(new THREE.Vector3(-hipHalf, 1.23, 0.72), ease);
        rHip.lerp(new THREE.Vector3(hipHalf, 1.23, 0.72), ease);
        lShoulder.lerp(new THREE.Vector3(-shoulderHalf, 1.24, 0.30), ease);
        rShoulder.lerp(new THREE.Vector3(shoulderHalf, 1.24, 0.30), ease);
      } else if (activeTrick === 'TAILWHIP' || activeTrick === 'WHIP' || activeTrick === 'TABLETOP') {
        this.pelvisGroup.position.x += ease * 0.24;
      }
    }

    solveTwoBoneLimb(
      lShoulder,
      lHandTarget,
      0.27,
      0.25,
      new THREE.Vector3(-0.72, 0.12, 0.6), // Elbows-out aggressive DH stance!
      this.leftArm.upper,
      this.leftArm.lower
    );
    solveTwoBoneLimb(
      rShoulder,
      rHandTarget,
      0.27,
      0.25,
      new THREE.Vector3(0.72, 0.12, 0.6),
      this.rightArm.upper,
      this.rightArm.lower
    );
    solveTwoBoneLimb(
      lHip,
      lFootTarget,
      0.41,
      0.40,
      new THREE.Vector3(-0.24, 0.25, -1),
      this.leftLeg.upper,
      this.leftLeg.lower
    );
    solveTwoBoneLimb(
      rHip,
      rFootTarget,
      0.41,
      0.40,
      new THREE.Vector3(0.24, 0.25, -1),
      this.rightLeg.upper,
      this.rightLeg.lower
    );
  }
}
