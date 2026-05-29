/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from "react";
import * as THREE from "three";
import { Telemetry, ThreatLevel } from "../types";

interface DigitalTwinProps {
  telemetry: Telemetry;
}

export default function DigitalTwin({ telemetry }: DigitalTwinProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Refs to hold objects we want to animate based on props
  const fanBladesRef = useRef<THREE.Group | null>(null);
  const fanSpinSpeed = useRef(0);
  const toxicParticlesRef = useRef<THREE.Points | null>(null);
  const particlePositions = useRef<Float32Array | null>(null);
  const particleSpeeds = useRef<number[]>([]);
  
  const alarmBeaconLightRef = useRef<THREE.PointLight | null>(null);
  const alarmBeaconMeshRef = useRef<THREE.Mesh | null>(null);
  const roomAmbientLightRef = useRef<THREE.AmbientLight | null>(null);
  const klaxonRotatingBeamRef = useRef<THREE.Group | null>(null);

  // User drag rotation state
  const mouseState = useRef({
    isDragging: false,
    prevX: 0,
    prevY: 0,
    rotX: 0.35,
    rotY: -0.45,
  });

  // Track telemetry changes for instant animation target adjustments
  const currentGas = useRef(150);
  const isExhaustActive = useRef(false);
  const isAlarmActive = useRef(false);
  const activeThreat = useRef<ThreatLevel>(ThreatLevel.SAFE);

  useEffect(() => {
    currentGas.current = telemetry.gasValue;
    isExhaustActive.current = telemetry.relay1;
    isAlarmActive.current = telemetry.relay2;
    activeThreat.current = telemetry.threatLevel;
  }, [telemetry]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;

    // --- Scene Setup ---
    const scene = new THREE.Scene();
    scene.background = null; // Transparent background to blend with CSS cyber card
    scene.fog = new THREE.FogExp2(0x020617, 0.015); // Deep slate-blue fog

    // --- Camera Setup ---
    const width = container.clientWidth;
    const height = container.clientHeight || 300;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 5, 12);
    camera.lookAt(0, 0, 0);

    // --- WebGL Renderer ---
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;

    // --- Ambient Lights ---
    const ambientLight = new THREE.AmbientLight(0x111e36, 1.2);
    scene.add(ambientLight);
    roomAmbientLightRef.current = ambientLight;

    // Dynamic warning spot
    const alarmLight = new THREE.PointLight(0x06b6d4, 0, 15);
    alarmLight.position.set(0, 2.2, 0);
    scene.add(alarmLight);
    alarmBeaconLightRef.current = alarmLight;

    // Direct lighting
    const directionLight = new THREE.DirectionalLight(0x2d436a, 0.8);
    directionLight.position.set(5, 8, 5);
    scene.add(directionLight);

    // --- Cyberpunk Containment Chamber Cage (Girders) ---
    const chamberGroup = new THREE.Group();
    scene.add(chamberGroup);

    // Structural floor grid lines
    const gridHelper = new THREE.GridHelper(10, 20, 0x0ea5e9, 0x1e293b);
    gridHelper.position.y = -1.5;
    chamberGroup.add(gridHelper);

    // Glowing framing outline coordinates
    const cageSize = 4.0;
    const halfSize = cageSize / 2;
    const cageHeight = 3.6;

    // Material options
    const cyberWireMaterial = new THREE.LineBasicMaterial({
      color: 0x0891b2,
      linewidth: 1.5,
      transparent: true,
      opacity: 0.35,
    });

    // Create wireframe bounding columns
    const corners = [
      [-halfSize, -halfSize],
      [halfSize, -halfSize],
      [halfSize, halfSize],
      [-halfSize, halfSize],
    ];

    corners.forEach(([cx, cz]) => {
      // Column geometries
      const points = [
        new THREE.Vector3(cx, -1.5, cz),
        new THREE.Vector3(cx, -1.5 + cageHeight, cz),
      ];
      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const colLine = new THREE.Line(geom, cyberWireMaterial);
      chamberGroup.add(colLine);
    });

    // Ceiling bounding loop
    const capPoints = [
      new THREE.Vector3(-halfSize, -1.5 + cageHeight, -halfSize),
      new THREE.Vector3(halfSize, -1.5 + cageHeight, -halfSize),
      new THREE.Vector3(halfSize, -1.5 + cageHeight, halfSize),
      new THREE.Vector3(-halfSize, -1.5 + cageHeight, halfSize),
      new THREE.Vector3(-halfSize, -1.5 + cageHeight, -halfSize),
    ];
    const capGeom = new THREE.BufferGeometry().setFromPoints(capPoints);
    const capLine = new THREE.Line(capGeom, cyberWireMaterial);
    chamberGroup.add(capLine);

    // --- Arduino UNO & Relay IoT Board Assembly ---
    // (Mimicking the user's custom photo hardware!)
    const boardAssembly = new THREE.Group();
    boardAssembly.position.set(0, -1.3, 0); // Position slightly above grid floor
    scene.add(boardAssembly);

    // 1. Box container (the cardboard protective box from their photo!)
    const boxGeom = new THREE.BoxGeometry(3.6, 0.4, 2.6);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0x27272a, // Charcoal plastic/paperboard feel
      roughness: 0.8,
      metalness: 0.1,
    });
    const mainBoxMesh = new THREE.Mesh(boxGeom, boxMat);
    mainBoxMesh.position.y = -0.15;
    boardAssembly.add(mainBoxMesh);

    // Cardboard inside details (yellowish edge)
    const boxInsideGeom = new THREE.BoxGeometry(3.5, 0.38, 2.5);
    const boxInsideMat = new THREE.MeshStandardMaterial({
      color: 0x1f1f23,
    });
    const insideBoxMesh = new THREE.Mesh(boxInsideGeom, boxInsideMat);
    insideBoxMesh.position.y = -0.13;
    boardAssembly.add(insideBoxMesh);

    // 2. Physical Arduino Uno (Blue board on the left)
    const arduino = new THREE.Group();
    arduino.position.set(-0.6, 0.1, -0.2); // Positioned inside the box
    boardAssembly.add(arduino);

    const ardPcbGeom = new THREE.BoxGeometry(1.4, 0.08, 1.0);
    const ardPcbMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7, // Distinct ocean blue PCB
      roughness: 0.4,
      metalness: 0.4,
    });
    const ardPcb = new THREE.Mesh(ardPcbGeom, ardPcbMat);
    arduino.add(ardPcb);

    // Microchip (ATmega328P block)
    const chipGeom = new THREE.BoxGeometry(0.4, 0.06, 0.15);
    const chipMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
    const chip = new THREE.Mesh(chipGeom, chipMat);
    chip.position.set(0, 0.05, 0.15);
    arduino.add(chip);

    // USB & Power jack ports
    const usbGeom = new THREE.BoxGeometry(0.35, 0.25, 0.35);
    const usbMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.9, roughness: 0.1 });
    const usbPort = new THREE.Mesh(usbGeom, usbMat);
    usbPort.position.set(-0.55, 0.1, -0.25);
    arduino.add(usbPort);

    const jackGeom = new THREE.BoxGeometry(0.3, 0.25, 0.25);
    const jackMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 });
    const powerJack = new THREE.Mesh(jackGeom, jackMat);
    powerJack.position.set(-0.55, 0.08, 0.25);
    arduino.add(powerJack);

    // On-board glowing power LED
    const ledGeom = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x10b981 }); // Green power light
    const powerLed = new THREE.Mesh(ledGeom, ledMat);
    powerLed.position.set(-0.1, 0.05, -0.38);
    arduino.add(powerLed);

    // 3. Dual-Channel Relay Module (black card with blue relay blocks as shown in the picture)
    const relayModule = new THREE.Group();
    relayModule.position.set(0.7, 0.1, 0.4);
    boardAssembly.add(relayModule);

    const relayPcbGeom = new THREE.BoxGeometry(0.9, 0.08, 1.1);
    const relayPcbMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 0.5 });
    const relayPcb = new THREE.Mesh(relayPcbGeom, relayPcbMat);
    relayModule.add(relayPcb);

    // The two blue relay blocks (raised cubes)
    const relayCubeGeom = new THREE.BoxGeometry(0.35, 0.4, 0.45);
    const relayCubeMat = new THREE.MeshStandardMaterial({
      color: 0x0066cc, // Royal blue of physical relays
      roughness: 0.5,
      metalness: 0.2,
    });

    const relay1Mesh = new THREE.Mesh(relayCubeGeom, relayCubeMat);
    relay1Mesh.position.set(-0.18, 0.22, 0);
    relayModule.add(relay1Mesh);

    const relay2Mesh = new THREE.Mesh(relayCubeGeom, relayCubeMat);
    relay2Mesh.position.set(0.18, 0.22, 0);
    relayModule.add(relay2Mesh);

    // 4. MQ-2 Gas Volatiles Sensor (standing upright on its breakout board)
    const mqSensor = new THREE.Group();
    mqSensor.position.set(0.4, 0.2, -0.5); // standing in the box
    boardAssembly.add(mqSensor);

    // Breakout board
    const mqPcbGeom = new THREE.BoxGeometry(0.8, 0.08, 0.6);
    const mqPcbMat = new THREE.MeshStandardMaterial({ color: 0x0b325c }); // Dark blue MQ breakout
    const mqPcb = new THREE.Mesh(mqPcbGeom, mqPcbMat);
    mqSensor.add(mqPcb);

    // Metallic cylindrical detector chamber on top
    const mqCanGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12);
    const mqCanMat = new THREE.MeshStandardMaterial({
      color: 0xa1a1aa, // Aluminum steel mesh visual
      metalness: 0.9,
      roughness: 0.2,
    });
    const mqCan = new THREE.Mesh(mqCanGeom, mqCanMat);
    mqCan.position.y = 0.2;
    mqSensor.add(mqCan);

    // Gold brass grid inside cylinder
    const mqGridGeom = new THREE.CylinderGeometry(0.23, 0.23, 0.31, 10);
    const mqGridMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Brass/copper core filaments
      wireframe: true,
    });
    const mqGrid = new THREE.Mesh(mqGridGeom, mqGridMat);
    mqGrid.position.y = 0.2;
    mqSensor.add(mqGrid);

    // Small gas particle source glow below cage
    const gasIndicatorLedGeom = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const gasIndicatorLedMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const gasIndicatorLed = new THREE.Mesh(gasIndicatorLedGeom, gasIndicatorLedMat);
    gasIndicatorLed.position.set(-0.25, 0.06, 0.15);
    mqSensor.add(gasIndicatorLed);

    // --- Auxiliary Alarm Beacon LED (Translucent Dome) ---
    const alarmGroup = new THREE.Group();
    alarmGroup.position.set(-1.3, 0.0, 0.7);
    boardAssembly.add(alarmGroup);

    const alarmBaseGeom = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 8);
    const alarmBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 });
    const alarmBase = new THREE.Mesh(alarmBaseGeom, alarmBaseMat);
    alarmGroup.add(alarmBase);

    const alarmDomeGeom = new THREE.SphereGeometry(0.09, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const alarmDomeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4, // glowing color
      transparent: true,
      opacity: 0.75,
    });
    const alarmDome = new THREE.Mesh(alarmDomeGeom, alarmDomeMat);
    alarmDome.position.y = 0.04;
    alarmGroup.add(alarmDome);
    alarmBeaconMeshRef.current = alarmDome;

    // --- Ceiling Exhaust Fan Assembly ---
    // (Activated by Relay 1!)
    const fanAssembly = new THREE.Group();
    fanAssembly.position.set(0, -1.5 + cageHeight, 0); // Stuck to ceiling of containment
    scene.add(fanAssembly);

    // Motor cylindrical base
    const motorGeom = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 12);
    const motorMat = new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      roughness: 0.5,
      metalness: 0.7,
    });
    const fanMotor = new THREE.Mesh(motorGeom, motorMat);
    fanMotor.position.y = -0.09;
    fanAssembly.add(fanMotor);

    // Spinning Blades Group
    const bladesGroup = new THREE.Group();
    bladesGroup.position.y = -0.19;
    fanAssembly.add(bladesGroup);
    fanBladesRef.current = bladesGroup;

    // Center peg
    const pegGeom = new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8);
    const pegMesh = new THREE.Mesh(pegGeom, motorMat);
    bladesGroup.add(pegMesh);

    // Propeller Blades (4 wireframe fans)
    const bladeGeom = new THREE.BoxGeometry(0.85, 0.015, 0.16);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
      metalness: 0.8,
    });

    for (let axis = 0; axis < 4; axis++) {
      const bMesh = new THREE.Mesh(bladeGeom, bladeMat);
      bMesh.rotation.y = (axis * Math.PI) / 2;
      bMesh.rotation.x = 0.14; // Slight diagonal pitch on blade
      // offset blade outward slightly
      bMesh.position.x = 0.45 * Math.cos((axis * Math.PI) / 2);
      bMesh.position.z = 0.45 * Math.sin((axis * Math.PI) / 2);
      bladesGroup.add(bMesh);
    }

    // --- Klaxon Emergency Revolving Spotlight Beam ---
    const klaxonGroup = new THREE.Group();
    klaxonGroup.position.set(0, -1.5 + cageHeight - 0.32, 0);
    scene.add(klaxonGroup);
    klaxonRotatingBeamRef.current = klaxonGroup;

    // Glowing cone representing revolving beam of light
    const coneGeom = new THREE.ConeGeometry(1.5, 4.0, 16, 1, true);
    coneGeom.rotateX(Math.PI / 2); // Point outward
    coneGeom.translate(0, 0, 2);  // Extend out
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0, // safe by default
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lightConeMesh = new THREE.Mesh(coneGeom, coneMat);
    klaxonGroup.add(lightConeMesh);

    // --- Gaseous Fog Toxic Particles Cloud ---
    const particleCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    particlePositions.current = positions;
    particleSpeeds.current = [];

    // Spread particles randomly through containment zone box boundaries
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (cageSize - 0.4);
      positions[i * 3 + 1] = -1.4 + Math.random() * (cageHeight - 0.4);
      positions[i * 3 + 2] = (Math.random() - 0.5) * (cageSize - 0.4);
      
      // Assign individual floating drift speed offset
      particleSpeeds.current.push(0.003 + Math.random() * 0.007);
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    // Glowing round gas particles texture mapped inside shader
    // We can simulate particles using point size and transparency
    const material = new THREE.PointsMaterial({
      size: 0.14,
      color: 0xa855f7, // safe gas is purplish/light violet
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);
    toxicParticlesRef.current = particles;

    // --- User Rotate Event handlers (Touch vs Click) ---
    const onMouseDown = (e: MouseEvent) => {
      mouseState.current.isDragging = true;
      mouseState.current.prevX = e.clientX;
      mouseState.current.prevY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!mouseState.current.isDragging) return;
      const deltaX = e.clientX - mouseState.current.prevX;
      const deltaY = e.clientY - mouseState.current.prevY;

      mouseState.current.prevX = e.clientX;
      mouseState.current.prevY = e.clientY;

      mouseState.current.rotY += deltaX * 0.007;
      mouseState.current.rotX += deltaY * 0.007;

      // Limit vertical rotation to avoid flipping upside down
      mouseState.current.rotX = Math.max(-0.4, Math.min(1.2, mouseState.current.rotX));
    };

    const onMouseUp = () => {
      mouseState.current.isDragging = false;
    };

    // Mobile touch
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        mouseState.current.isDragging = true;
        mouseState.current.prevX = e.touches[0].clientX;
        mouseState.current.prevY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!mouseState.current.isDragging || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - mouseState.current.prevX;
      const deltaY = e.touches[0].clientY - mouseState.current.prevY;

      mouseState.current.prevX = e.touches[0].clientX;
      mouseState.current.prevY = e.touches[0].clientY;

      mouseState.current.rotY += deltaX * 0.008;
      mouseState.current.rotX += deltaY * 0.008;
      mouseState.current.rotX = Math.max(-0.4, Math.min(1.2, mouseState.current.rotX));
    };

    const onTouchEnd = () => {
      mouseState.current.isDragging = false;
    };

    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd);

    // --- Animation loop ---
    let animFrameId: number;
    let clock = new THREE.Clock();

    const animateScene = () => {
      animFrameId = requestAnimationFrame(animateScene);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Set user interactive drag rotation
      chamberGroup.rotation.y = mouseState.current.rotY;
      chamberGroup.rotation.x = mouseState.current.rotX;
      boardAssembly.rotation.y = mouseState.current.rotY;
      boardAssembly.rotation.x = mouseState.current.rotX;

      // Dynamic adjustment based on telemetry state
      const dangerPower = (currentGas.current - 150) / (900 - 150); // normalized gas value
      const boundedDanger = Math.max(0, Math.min(1, dangerPower));

      // 1. Spanning ceiling fan rotation
      if (isExhaustActive.current) {
        // Accelerate to target speed
        fanSpinSpeed.current = THREE.MathUtils.lerp(fanSpinSpeed.current, 12, 1 * delta);
      } else {
        // Decelerate
        fanSpinSpeed.current = THREE.MathUtils.lerp(fanSpinSpeed.current, 0, 0.8 * delta);
      }
      if (fanBladesRef.current && fanSpinSpeed.current > 0.01) {
        fanBladesRef.current.rotation.y += fanSpinSpeed.current * delta;
      }

      // 2. Animate and density adjust gas particles
      if (toxicParticlesRef.current && particlePositions.current) {
        const pointsObj = toxicParticlesRef.current;
        const positions = particlePositions.current;

        // Shift color and size as toxicity increases
        // Safe (cyan) -> Warning (orange/purple) -> Toxic Critical (yellow-green)
        const tColor = pointsObj.material as THREE.PointsMaterial;
        
        let targetSize = 0.12 + boundedDanger * 0.28;
        tColor.size = THREE.MathUtils.lerp(tColor.size, targetSize, 2 * delta);

        if (activeThreat.current === ThreatLevel.CRITICAL) {
          // Deep sick gas yellow-green
          tColor.color.lerp(new THREE.Color(0xb5e61d), 0.1);
          tColor.opacity = THREE.MathUtils.lerp(tColor.opacity, 0.65, 0.1);
        } else if (activeThreat.current === ThreatLevel.WARNING) {
          // Warning orange/amber
          tColor.color.lerp(new THREE.Color(0xf59e0b), 0.1);
          tColor.opacity = THREE.MathUtils.lerp(tColor.opacity, 0.4, 0.1);
        } else {
          // Safe soft cyan/purple
          tColor.color.lerp(new THREE.Color(0x38bdf8), 0.1);
          tColor.opacity = THREE.MathUtils.lerp(tColor.opacity, 0.15, 0.1);
        }

        // Float particles
        const speedMultiplier = 1 + boundedDanger * 6.5;
        for (let i = 0; i < particleCount; i++) {
          const speed = particleSpeeds.current[i] * speedMultiplier;
          
          // Move vertically upwards (sinusoidal lateral drift)
          positions[i * 3 + 1] += speed;
          positions[i * 3] += Math.sin(elapsed * 1.5 + i) * 0.003;
          
          // Re-spawn floor height if exiting ceiling
          if (positions[i * 3 + 1] > -1.5 + cageHeight) {
            positions[i * 3 + 1] = -1.5 + Math.random() * 0.3; // spawn near base board
            positions[i * 3] = (Math.random() - 0.5) * (cageSize - 0.4);
            positions[i * 3 + 2] = (Math.random() - 0.5) * (cageSize - 0.4);
          }
        }
        pointsObj.geometry.attributes.position.needsUpdate = true;
      }

      // 3. Dynamic ambient lighting, warning indicator domes & rotating klaxon
      if (alarmBeaconLightRef.current && alarmBeaconMeshRef.current && roomAmbientLightRef.current) {
        const beaconL = alarmBeaconLightRef.current;
        const beaconM = alarmBeaconMeshRef.current.material as THREE.MeshBasicMaterial;
        const ambL = roomAmbientLightRef.current;

        if (activeThreat.current === ThreatLevel.CRITICAL) {
          // Flashing intense warning red
          const pulseSpeed = 15;
          const intens = Math.sin(elapsed * pulseSpeed) * 3 + 5;
          beaconL.intensity = intens;
          beaconL.color.setHex(0xef4444);

          // Pulsating translucent dome
          beaconM.color.setHex(0xef4444);
          beaconM.opacity = 0.5 + Math.sin(elapsed * pulseSpeed) * 0.4;

          // Dim room lighting to make warning glow dominant
          ambL.color.setHex(0x0a0b16);

          // Blare revolving spotlight cone
          if (klaxonRotatingBeamRef.current) {
            const klaxon = klaxonRotatingBeamRef.current;
            klaxon.rotation.y += 4.5 * delta; // Spin beam fast
            const coneMesh = klaxon.children[0] as THREE.Mesh;
            const coneMat = coneMesh.material as THREE.MeshBasicMaterial;
            coneMat.opacity = 0.28 + Math.sin(elapsed * 4) * 0.1; // make beam visible
          }

        } else if (activeThreat.current === ThreatLevel.WARNING) {
          // Warm pulsating orange alert
          const pulseSpeed = 6;
          const intens = Math.sin(elapsed * pulseSpeed) * 1.5 + 2.5;
          beaconL.intensity = intens;
          beaconL.color.setHex(0xf59e0b);

          beaconM.color.setHex(0xf59e0b);
          beaconM.opacity = 0.4 + Math.sin(elapsed * pulseSpeed) * 0.25;

          ambL.color.setHex(0x11162a);

          // Hide spotlight
          if (klaxonRotatingBeamRef.current) {
            const klaxon = klaxonRotatingBeamRef.current;
            const coneMesh = klaxon.children[0] as THREE.Mesh;
            const coneMat = coneMesh.material as THREE.MeshBasicMaterial;
            coneMat.opacity = 0;
          }

        } else {
          // Calm stable state: Cyan beacon, bright room ambient
          beaconL.intensity = 0.5;
          beaconL.color.setHex(0x06b6d4);

          beaconM.color.setHex(0x06b6d4);
          beaconM.opacity = 0.25;

          ambL.color.setHex(0x18243a);

          // Hide spotlight
          if (klaxonRotatingBeamRef.current) {
            const klaxon = klaxonRotatingBeamRef.current;
            const coneMesh = klaxon.children[0] as THREE.Mesh;
            const coneMat = coneMesh.material as THREE.MeshBasicMaterial;
            coneMat.opacity = 0;
          }
        }
      }

      // Rotate camera subtle automatic hover drift if dragging is dormant
      if (!mouseState.current.isDragging) {
        mouseState.current.rotY += 0.02 * delta; // peaceful rotate
      }

      renderer.render(scene, camera);
    };

    animateScene();

    // --- Responsive size management ---
    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight || 300;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    window.addEventListener("resize", handleResize);

    // --- Cleanup resources ---
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener("resize", handleResize);

      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);

      scene.clear();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[300px] relative select-none bg-[#050608]/30 overflow-hidden"
    >
      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" id="digital_twin_canvas" />

      {/* CyberHUD Overlays */}
      <div className="absolute top-3 left-3 bg-black/80 border border-cyber-cyan/30 text-cyber-cyan font-mono text-[9px] px-2 py-1 rounded tracking-wider backdrop-blur-md font-bold">
        TWIN LINK_ESTABLISHED // TARGET: ROOM_01
      </div>

      <div className="absolute bottom-3 left-3 bg-black/80 border border-cyan-900/40 text-slate-400 font-mono text-[8px] px-2.5 py-1.5 rounded backdrop-blur-md space-y-0.5">
        <div className="flex justify-between gap-3 text-cyber-cyan font-bold border-b border-cyan-900/30 pb-0.5 mb-1 font-display uppercase tracking-widest text-[7.5px]">
          <span>ACTIVE COUPLERS</span>
          <span>VAL</span>
        </div>
        <div className="flex justify-between gap-4 font-bold">
          <span>VENT (R1) EXHAUST:</span>
          <span className={telemetry.relay1 ? "text-green-400 animate-pulse" : "text-slate-600"}>
            {telemetry.relay1 ? "SPINNING" : "STANDBY"}
          </span>
        </div>
        <div className="flex justify-between gap-4 font-bold">
          <span>BUZZ (R2) ALARM:</span>
          <span className={telemetry.relay2 ? "text-cyber-red animate-pulse" : "text-slate-600"}>
            {telemetry.relay2 ? "ON" : "OFF"}
          </span>
        </div>
        <div className="flex justify-between gap-4 font-bold">
          <span>DRIFT PARTICLES:</span>
          <span className="text-cyber-amber">{telemetry.gasValue} PPM</span>
        </div>
      </div>

      {/* Direction guidelines */}
      <div className="absolute bottom-3 right-3 text-slate-600 font-mono text-[8px] uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded pointer-events-none font-bold">
        [CLICK + DRAG TO ROTATE DIGITAL TWIN]
      </div>
    </div>
  );
}
