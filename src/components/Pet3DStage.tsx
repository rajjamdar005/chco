'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import type { PetSfx } from '@/lib/sfx';
import { trackToyAction, type StageMode } from '@/lib/analytics';

export interface Pet3DStageHandle {
  setMode: (mode: StageMode) => void;
  bark: () => void;
  pet: () => void;
  dropBone: () => void;
  tossBall: () => void;
}

interface Pet3DStageProps {
  mode: StageMode;
  sfx: PetSfx;
  onSay: (message: string) => void;
  onModeChange: (mode: StageMode) => void;
}

interface FloatingParticle {
  mesh: THREE.Mesh;
  life: number;
}

interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
}

interface BoneState {
  x: number;
  y: number;
  vy: number;
}

export const Pet3DStage = forwardRef<Pet3DStageHandle, Pet3DStageProps>(
  function Pet3DStage({ mode, sfx, onSay, onModeChange }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [webglFailed, setWebglFailed] = useState(false);

    const apiRef = useRef<Pet3DStageHandle | null>(null);
    const onSayRef = useRef(onSay);
    const onModeChangeRef = useRef(onModeChange);
    onSayRef.current = onSay;
    onModeChangeRef.current = onModeChange;

    useImperativeHandle(ref, () => ({
      setMode: (next) => apiRef.current?.setMode(next),
      bark: () => apiRef.current?.bark(),
      pet: () => apiRef.current?.pet(),
      dropBone: () => apiRef.current?.dropBone(),
      tossBall: () => apiRef.current?.tossBall(),
    }));

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFailed(true);
        return;
      }

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const scene = new THREE.Scene();

      const width = container.clientWidth || 600;
      const height = container.clientHeight || 390;

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
      camera.position.set(0, 2.2, 8.2);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const hemiLight = new THREE.HemisphereLight(0xfff9ee, 0xd8c9b4, 1.35);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.6);
      keyLight.position.set(4.5, 7.5, 5.5);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const shadowBound = 5.5;
      keyLight.shadow.camera.left = -shadowBound;
      keyLight.shadow.camera.right = shadowBound;
      keyLight.shadow.camera.top = shadowBound;
      keyLight.shadow.camera.bottom = -shadowBound;
      keyLight.shadow.bias = -0.001;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xafd8fb, 0.55);
      rimLight.position.set(-5, 3.5, -4);
      scene.add(rimLight);

      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xfaf7ee,
        roughness: 0.9,
        metalness: 0.02,
      });
      const floor = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 4.55, 0.24, 48),
        floorMat
      );
      floor.position.y = -0.12;
      floor.receiveShadow = true;
      scene.add(floor);

      const rimRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.42, 0.035, 12, 64),
        new THREE.MeshStandardMaterial({ color: 0x1f1611, roughness: 0.6 })
      );
      rimRing.rotation.x = Math.PI / 2;
      rimRing.position.y = 0.01;
      scene.add(rimRing);

      const stageRoot = new THREE.Group();
      scene.add(stageRoot);

      // 3D Red-Roofed Doghouse
      const houseGroup = new THREE.Group();
      houseGroup.position.set(-2.35, 0, -0.35);
      houseGroup.rotation.y = 0.28;

      const houseBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 1.05, 1.45),
        new THREE.MeshStandardMaterial({ color: 0xfaf0dc, roughness: 0.75 })
      );
      houseBody.position.y = 0.525;
      houseBody.castShadow = true;
      houseBody.receiveShadow = true;
      houseGroup.add(houseBody);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.22, 0.86, 4),
        new THREE.MeshStandardMaterial({ color: 0xe33529, roughness: 0.6 })
      );
      roof.position.y = 1.44;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      houseGroup.add(roof);

      const doorMat = new THREE.MeshStandardMaterial({ color: 0x261712, roughness: 0.9 });
      const doorBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.08), doorMat);
      doorBox.position.set(0, 0.27, 0.72);
      const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), doorMat);
      doorArch.rotation.x = Math.PI / 2;
      doorArch.position.set(0, 0.54, 0.72);
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.16, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1f1611, roughness: 0.5 })
      );
      plate.position.set(0, 0.94, 0.73);
      houseGroup.add(doorBox, doorArch, plate);
      stageRoot.add(houseGroup);

      // 3D MacPet Dog
      let currentMode: StageMode = 'normal';
      let dogX = 0.7;
      let dogDir = 1;
      let targetX: number | null = null;
      let barkTimer = 0;
      let dizzyTimer = 0;
      let purrTimer = 0;
      let houseTapCount = 0;
      let sleepingInHouse = false;
      let cameraShake = 0;
      let orbitYaw = -0.22;
      let orbitPitch = 0.26;
      let isDragging = false;
      let dragMoved = false;
      let lastPointer = { x: 0, y: 0 };

      const particles: FloatingParticle[] = [];
      let ballState: BallState | null = null;
      let boneState: BoneState | null = null;

      const dogRoot = new THREE.Group();
      dogRoot.position.set(dogX, 0, 0.25);

      const coatMat = new THREE.MeshStandardMaterial({ color: 0xf7a440, roughness: 0.55 });
      const farCoatMat = new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.6 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x24150f, roughness: 0.4 });
      const oliveMat = new THREE.MeshStandardMaterial({ color: 0x6e8f40, roughness: 0.45 });
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff7a9e, roughness: 0.5 });

      const bodyGroup = new THREE.Group();
      bodyGroup.position.y = 0.62;
      dogRoot.add(bodyGroup);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.68, 12, 20), coatMat);
      torso.rotation.z = Math.PI / 2;
      torso.castShadow = true;
      bodyGroup.add(torso);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.48, 0.14, 0);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 8, 12), coatMat);
      tail.position.set(-0.08, 0.22, 0);
      tail.rotation.z = 0.42;
      tail.castShadow = true;
      tailPivot.add(tail);
      bodyGroup.add(tailPivot);

      const makeLeg = (x: number, z: number, mat: THREE.Material) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, 0.44, z);
        const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 8, 12), mat);
        legMesh.position.y = -0.21;
        legMesh.castShadow = true;
        pivot.add(legMesh);
        dogRoot.add(pivot);
        return pivot;
      };

      const legFL = makeLeg(0.32, 0.19, coatMat);
      const legFR = makeLeg(0.32, -0.19, farCoatMat);
      const legBL = makeLeg(-0.32, 0.19, coatMat);
      const legBR = makeLeg(-0.32, -0.19, farCoatMat);

      const headGroup = new THREE.Group();
      headGroup.position.set(0.38, 0.24, 0);
      bodyGroup.add(headGroup);

      const neckHead = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 10, 16), coatMat);
      neckHead.position.set(0, 0.24, 0);
      neckHead.castShadow = true;
      headGroup.add(neckHead);

      const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 10, 16), coatMat);
      snout.rotation.z = Math.PI / 2;
      snout.position.set(0.28, 0.34, 0);
      snout.castShadow = true;
      headGroup.add(snout);

      const jawMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.2, 8, 12), coatMat);
      jawMesh.rotation.z = Math.PI / 2;
      jawMesh.position.set(0.24, 0.21, 0);
      headGroup.add(jawMesh);

      const tongueMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 6, 10), pinkMat);
      tongueMesh.position.set(0.32, 0.19, 0);
      tongueMesh.rotation.z = -0.35;
      tongueMesh.visible = false;
      headGroup.add(tongueMesh);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), darkMat);
      nose.position.set(0.51, 0.39, 0);
      headGroup.add(nose);

      const eyeGeo = new THREE.SphereGeometry(0.048, 12, 12);
      const eyeL = new THREE.Mesh(eyeGeo, darkMat);
      eyeL.position.set(0.16, 0.42, 0.17);
      const eyeR = new THREE.Mesh(eyeGeo, darkMat);
      eyeR.position.set(0.16, 0.42, -0.17);
      headGroup.add(eyeL, eyeR);

      const cheekGeo = new THREE.SphereGeometry(0.055, 10, 10);
      const cheekL = new THREE.Mesh(cheekGeo, pinkMat);
      cheekL.scale.set(1.2, 0.7, 0.5);
      cheekL.position.set(0.14, 0.31, 0.2);
      const cheekR = cheekL.clone();
      cheekR.position.z = -0.2;
      cheekL.visible = false;
      cheekR.visible = false;
      headGroup.add(cheekL, cheekR);

      const earGeo = new THREE.CapsuleGeometry(0.075, 0.2, 8, 12);
      const earL = new THREE.Mesh(earGeo, coatMat);
      earL.position.set(-0.04, 0.6, 0.12);
      earL.castShadow = true;
      const earR = new THREE.Mesh(earGeo, farCoatMat);
      earR.position.set(0.02, 0.58, -0.12);
      earR.castShadow = true;
      headGroup.add(earL, earR);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.048, 10, 24), darkMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0.02, 0.04, 0);
      headGroup.add(collar);

      const tag = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), oliveMat);
      tag.scale.set(0.7, 1, 1);
      tag.position.set(0.24, -0.02, 0);
      headGroup.add(tag);

      const coneGeo = new THREE.ConeGeometry(0.95, 2.8, 24, 1, true);
      coneGeo.translate(0, -1.4, 0);
      coneGeo.rotateZ(Math.PI / 2);
      const flashlightBeam = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffe670,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      flashlightBeam.position.set(0.28, 0, 0);
      flashlightBeam.visible = false;
      headGroup.add(flashlightBeam);

      const starsGroup = new THREE.Group();
      starsGroup.position.set(0.08, 0.85, 0);
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xffd13b,
        emissive: 0xaa7700,
        roughness: 0.3,
      });
      for (let i = 0; i < 4; i++) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), starMat);
        const angle = (i / 4) * Math.PI * 2;
        star.position.set(Math.cos(angle) * 0.38, 0, Math.sin(angle) * 0.38);
        starsGroup.add(star);
      }
      starsGroup.visible = false;
      headGroup.add(starsGroup);

      stageRoot.add(dogRoot);

      // 3D Tennis Ball & Bone Treat
      const ballMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xd6f33a, roughness: 0.65 })
      );
      ballMesh.castShadow = true;
      ballMesh.visible = false;
      stageRoot.add(ballMesh);

      const boneGroup = new THREE.Group();
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.5 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 12), boneMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.castShadow = true;
      boneGroup.add(shaft);
      [-0.18, 0.18].forEach((x) => {
        [-0.045, 0.045].forEach((z) => {
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), boneMat);
          knob.position.set(x, 0, z);
          knob.castShadow = true;
          boneGroup.add(knob);
        });
      });
      boneGroup.visible = false;
      stageRoot.add(boneGroup);

      const spawnFloatingParticle = (colorHex: number) => {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 10),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
        );
        mesh.position.set(
          dogRoot.position.x + (Math.random() - 0.5) * 0.5,
          1.35,
          0.35 + (Math.random() - 0.5) * 0.2
        );
        stageRoot.add(mesh);
        particles.push({ mesh, life: 1.1 });
      };

      const setMode = (nextMode: StageMode) => {
        currentMode = nextMode;
        sleepingInHouse = false;
        houseTapCount = 0;

        if (nextMode === 'normal') {
          coatMat.color.setHex(0xf7a440);
          farCoatMat.color.setHex(0xd9822b);
          hemiLight.intensity = 1.35;
          keyLight.intensity = 1.6;
          flashlightBeam.visible = false;
          tongueMesh.visible = false;
          starsGroup.visible = false;
          cheekL.visible = false;
          cheekR.visible = false;
          floorMat.color.setHex(0xfaf7ee);
          onSayRef.current('Trotting across your Mac desktop!');
        } else if (nextMode === 'hot') {
          coatMat.color.setHex(0xfa7248);
          farCoatMat.color.setHex(0xd84f2a);
          hemiLight.intensity = 1.45;
          keyLight.intensity = 1.8;
          flashlightBeam.visible = false;
          tongueMesh.visible = true;
          starsGroup.visible = false;
          floorMat.color.setHex(0xfce6d8);
          onSayRef.current('78°C Thermal Spike! Panting for cool air...');
        } else if (nextMode === 'dark') {
          coatMat.color.setHex(0xf7a440);
          farCoatMat.color.setHex(0xd9822b);
          hemiLight.intensity = 0.38;
          keyLight.intensity = 0.25;
          flashlightBeam.visible = true;
          tongueMesh.visible = false;
          starsGroup.visible = false;
          floorMat.color.setHex(0x2a3148);
          targetX = -1.6;
          onSayRef.current('< 4 lux! Flashlight on, heading to doghouse...');
        } else if (nextMode === 'slam') {
          dizzyTimer = 3.2;
          cameraShake = 0.35;
          starsGroup.visible = true;
          flashlightBeam.visible = false;
          sfx.boing();
          onSayRef.current('Whoa! Desk slam detected — everything is spinning!');
        }

        onModeChangeRef.current(nextMode);
      };

      const bark = () => {
        barkTimer = 0.45;
        sfx.bark(currentMode === 'slam');
        onSayRef.current('ARF! WOOF!');
      };

      const pet = () => {
        purrTimer = 2.0;
        cheekL.visible = true;
        cheekR.visible = true;
        sfx.chirp();
        spawnFloatingParticle(0xff6b93);
        onSayRef.current('Touch ID headpats!! Best human ever!');
      };

      const dropBone = () => {
        const bx = dogX > 0 ? -0.4 : 1.7;
        boneGroup.position.set(bx, 0.9, 0.25);
        boneGroup.visible = true;
        boneState = { x: bx, y: 0.9, vy: 0 };
        targetX = bx;
        onSayRef.current('Yum! Bone treat dropped!');
      };

      const tossBall = () => {
        ballMesh.visible = true;
        ballState = {
          x: -1.4,
          y: 1.8,
          vx: 2.2,
          vy: 1.5,
          ttl: 4.5,
        };
        targetX = 1.4;
        bark();
        onSayRef.current('Fetch!! Ball bounced across the Mac!');
      };

      apiRef.current = { setMode, bark, pet, dropBone, tossBall };

      const handleTap = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);

        const houseHits = raycaster.intersectObject(houseGroup, true);
        if (houseHits.length > 0 && sleepingInHouse) {
          houseTapCount += 1;
          if (houseTapCount < 3) {
            onSayRef.current(`*muffled bark* stop knocking! (${houseTapCount}/3)`);
            sfx.bark(false);
          } else {
            houseTapCount = 0;
            trackToyAction('wake_house');
            setMode('normal');
            onSayRef.current("I'm awake! Let's trot!");
            sfx.chirp();
          }
          return;
        }
        trackToyAction('pet');
        pet();
      };

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        dragMoved = false;
        lastPointer = { x: e.clientX, y: e.clientY };
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - lastPointer.x;
        const dy = e.clientY - lastPointer.y;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
        orbitYaw += dx * 0.008;
        orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.006, 0.08, 0.72);
        lastPointer = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!isDragging) return;
        isDragging = false;
        if (!dragMoved) {
          handleTap(e);
        } else {
          trackToyAction('orbit_stage');
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      const resize = () => {
        const w = container.clientWidth || 600;
        const h = container.clientHeight || 390;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);

      const clock = new THREE.Clock();
      let rafId = 0;

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        const radius = 8.1;
        const shakeX = cameraShake > 0 ? Math.sin(t * 52) * cameraShake : 0;
        const shakeY = cameraShake > 0 ? Math.cos(t * 46) * cameraShake * 0.6 : 0;
        cameraShake = Math.max(0, cameraShake - dt * 0.9);

        camera.position.set(
          Math.sin(orbitYaw) * radius + shakeX,
          2.1 + Math.sin(orbitPitch) * 2.4 + shakeY,
          Math.cos(orbitYaw) * radius
        );
        camera.lookAt(-0.1, 0.75, 0);

        const speed = sleepingInHouse ? 0 : currentMode === 'hot' ? 0.55 : 0.95;
        if (!sleepingInHouse && targetX !== null) {
          const diff = targetX - dogX;
          if (Math.abs(diff) < 0.14) {
            if (boneState) {
              boneGroup.visible = false;
              boneState = null;
              sfx.chomp();
              spawnFloatingParticle(0x6e8f40);
              onSayRef.current('*chomp chomp* +Health +Happiness!');
            }
            if (currentMode === 'dark') {
              sleepingInHouse = true;
              flashlightBeam.visible = false;
              onSayRef.current('Zzz... tucked inside doghouse (tap house 3x to wake)');
            }
            targetX = null;
          } else {
            dogDir = diff > 0 ? 1 : -1;
            dogX += dogDir * speed * 1.45 * dt;
          }
        } else if (!sleepingInHouse && !reducedMotion) {
          dogX += dogDir * speed * dt;
          if (dogX > 2.2) dogDir = -1;
          if (dogX < -0.5) dogDir = 1;
        }

        dogRoot.position.x = dogX;
        const targetRotY = dogDir > 0 ? 0 : Math.PI;
        dogRoot.rotation.y = THREE.MathUtils.lerp(dogRoot.rotation.y, targetRotY, 0.16);

        const targetScale = sleepingInHouse ? 0.45 : 1.0;
        dogRoot.scale.setScalar(THREE.MathUtils.lerp(dogRoot.scale.x, targetScale, 0.12));
        if (sleepingInHouse) {
          dogRoot.position.z = THREE.MathUtils.lerp(dogRoot.position.z, -0.35, 0.12);
          dogRoot.position.x = THREE.MathUtils.lerp(dogRoot.position.x, -2.35, 0.12);
        } else {
          dogRoot.position.z = THREE.MathUtils.lerp(dogRoot.position.z, 0.25, 0.12);
        }

        const walkPhase = t * 10.0;
        const isMoving = !sleepingInHouse && !reducedMotion;
        const swingA = isMoving ? Math.sin(walkPhase) * 0.42 : 0;
        const swingB = isMoving ? Math.sin(walkPhase + Math.PI) * 0.42 : 0;
        legFL.rotation.z = swingA;
        legBR.rotation.z = swingA;
        legFR.rotation.z = swingB;
        legBL.rotation.z = swingB;

        bodyGroup.position.y = 0.62 + (isMoving ? Math.abs(Math.sin(walkPhase)) * 0.045 : 0);

        const wagSpeed = purrTimer > 0 ? 18 : 7;
        tailPivot.rotation.x = Math.sin(t * wagSpeed) * (purrTimer > 0 ? 0.45 : 0.18);

        if (barkTimer > 0) {
          barkTimer = Math.max(0, barkTimer - dt);
          jawMesh.position.y = 0.14;
          jawMesh.rotation.z = Math.PI / 2 - 0.35;
          tongueMesh.visible = true;
        } else {
          jawMesh.position.y = 0.21;
          jawMesh.rotation.z = Math.PI / 2;
          if (currentMode !== 'hot') tongueMesh.visible = false;
        }

        if (purrTimer > 0) {
          purrTimer = Math.max(0, purrTimer - dt);
          if (purrTimer === 0) {
            cheekL.visible = false;
            cheekR.visible = false;
          }
        }

        if (dizzyTimer > 0) {
          dizzyTimer = Math.max(0, dizzyTimer - dt);
          starsGroup.rotation.y += dt * 4.5;
          headGroup.rotation.z = Math.sin(t * 14) * 0.16;
          if (dizzyTimer === 0) {
            starsGroup.visible = false;
            headGroup.rotation.z = 0;
          }
        } else {
          headGroup.rotation.z = isMoving ? Math.sin(walkPhase * 2) * 0.03 : 0;
        }

        if (boneState) {
          if (boneState.y > 0.08) {
            boneState.vy -= 9.5 * dt;
            boneState.y = Math.max(0.08, boneState.y + boneState.vy * dt);
          }
          boneGroup.position.set(boneState.x, boneState.y, 0.25);
          boneGroup.rotation.y += dt * 1.4;
        }

        if (ballState) {
          ballState.ttl -= dt;
          ballState.vy -= 9.8 * dt;
          ballState.x += ballState.vx * dt;
          ballState.y += ballState.vy * dt;
          if (ballState.y < 0.18) {
            ballState.y = 0.18;
            ballState.vy = Math.abs(ballState.vy) * 0.68;
            ballState.vx *= 0.85;
          }
          if (Math.abs(ballState.x) > 3.2) ballState.vx *= -0.8;
          ballMesh.position.set(ballState.x, ballState.y, 0.55);
          ballMesh.rotation.z -= ballState.vx * dt * 2.5;
          if (ballState.ttl <= 0) {
            ballMesh.visible = false;
            ballState = null;
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          p.mesh.position.y += dt * 0.8;
          const mat = p.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, p.life);
          if (p.life <= 0) {
            stageRoot.remove(p.mesh);
            p.mesh.geometry.dispose();
            mat.dispose();
            particles.splice(i, 1);
          }
        }

        renderer.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
        renderer.dispose();
        apiRef.current = null;
      };
    }, [sfx]);

    const wrapClass = [
      'canvas-wrap',
      mode === 'dark' ? 'is-dark' : '',
      mode === 'hot' ? 'is-hot' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div ref={containerRef} className={wrapClass}>
        {webglFailed ? (
          <div
            style={{
              display: 'grid',
              placeItems: 'center',
              height: '100%',
              padding: '2rem',
              textAlign: 'center',
            }}
          >
            <img
              src="/assets/macpet-icon.png"
              alt="MacPet dog icon"
              width={140}
              height={140}
              style={{ borderRadius: 28, border: '2px solid #1F1611' }}
            />
            <p style={{ marginTop: '1rem', fontWeight: 700 }}>
              3D preview unavailable in this browser — download MacPet below to run natively on macOS.
            </p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="pet-canvas"
            aria-label="3D interactive MacPet dog and doghouse"
          />
        )}
      </div>
    );
  }
);
