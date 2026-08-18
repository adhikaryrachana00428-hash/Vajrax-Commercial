'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface StlViewerProps {
  file: File | null;
  boundingBox?: { x: number; y: number; z: number };
  color?: string; // 'WHITE' or 'BLACK'
  onChangeFile?: () => void;
}

export default function StlViewer({ file, boundingBox, color = 'WHITE', onChangeFile }: StlViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWireframe, setIsWireframe] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const isBlackFilament = color === 'BLACK';

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene setup: Pure Pitch Black `#000000` or `#e4e4e7` (light grey) for Black filament
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isBlackFilament ? '#e4e4e7' : '#000000');

    // 2. Dynamic Monochrome Grid Floor
    const gridColor1 = isBlackFilament ? 0x94a3b8 : 0x3f3f46;
    const gridColor2 = isBlackFilament ? 0xc084fc : 0x18181b;
    const gridHelper = new THREE.GridHelper(1200, 60, isBlackFilament ? 0x94a3b8 : 0x3f3f46, isBlackFilament ? 0xcbced6 : 0x18181b);
    gridHelper.position.y = -0.1;
    scene.add(gridHelper);
    gridRef.current = gridHelper;

    // 3. Camera setup
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      2000
    );
    camera.position.set(160, 140, 160);

    // 4. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    // Clean container before appending
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 5. Orbit Controls (Constrained to stay on top of build plate)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // Keep view above grid floor
    controlsRef.current = controls;

    // 6. High-Contrast Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(200, 300, 200);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa1a1aa, 0.6);
    dirLight2.position.set(-200, -100, -200);
    scene.add(dirLight2);

    // 7. Load STL file if provided
    if (file) {
      setLoading(true);
      setError(null);

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const contents = e.target?.result as ArrayBuffer;
          const loader = new STLLoader();
          const geometry = loader.parse(contents);

          // Center geometry
          geometry.computeBoundingBox();
          geometry.center();

          // Metallic Slate/Zinc Material Shading
          const meshColor = isBlackFilament ? 0x18181b : 0xe4e4e7;
          const material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(meshColor),
            roughness: 0.25,
            metalness: 0.75,
            wireframe: isWireframe,
          });

          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          scene.add(mesh);
          meshRef.current = mesh;

          // Auto-fit camera to geometry bounding sphere
          const boundingSphere = geometry.boundingSphere;
          if (boundingSphere) {
            const radius = boundingSphere.radius;
            const targetDistance = radius * 3.2;
            camera.position.set(targetDistance, targetDistance * 0.8, targetDistance);
            controls.target.set(0, 0, 0);
            controls.update();
          }

          setLoading(false);
        } catch (err: any) {
          setError('Failed to parse 3D STL file structure.');
          setLoading(false);
        }
      };

      reader.onerror = () => {
        setError('Failed to read STL file.');
        setLoading(false);
      };

      reader.readAsArrayBuffer(file);
    } else {
      // Default placeholder cube mesh
      const geom = new THREE.BoxGeometry(60, 60, 60);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3f3f46,
        wireframe: true,
      });
      const placeholderMesh = new THREE.Mesh(geom, mat);
      scene.add(placeholderMesh);
      meshRef.current = placeholderMesh;
    }

    // 8. Animation Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Observer to ensure exact dimensions fit parent container dynamically
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [file]);

  // Dynamically update background, grid floor, and mesh color when filament changes
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(isBlackFilament ? '#e4e4e7' : '#000000');

      if (gridRef.current) {
        sceneRef.current.remove(gridRef.current);
        gridRef.current.geometry.dispose();
      }
      const gridColor1 = isBlackFilament ? 0x94a3b8 : 0x3f3f46;
      const gridColor2 = isBlackFilament ? 0xcbced6 : 0x18181b;
      const newGrid = new THREE.GridHelper(1200, 60, gridColor1, gridColor2);
      newGrid.position.y = -0.1;
      sceneRef.current.add(newGrid);
      gridRef.current = newGrid;
    }

    if (meshRef.current && meshRef.current.material instanceof THREE.MeshStandardMaterial) {
      const meshColor = isBlackFilament ? 0x18181b : 0xe4e4e7;
      meshRef.current.material.color = new THREE.Color(meshColor);
      meshRef.current.material.wireframe = isWireframe;
      meshRef.current.material.needsUpdate = true;
    }
  }, [color, isWireframe, isBlackFilament]);

  return (
    <div
      className={`relative w-full h-full min-h-[460px] flex-1 rounded border transition-colors duration-300 overflow-hidden group ${
        isBlackFilament ? 'bg-[#e4e4e7] border-zinc-400' : 'bg-[#000000] border-zinc-800'
      }`}
    >
      {/* Canvas Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Loading Overlay */}
      {loading && (
        <div
          className={`absolute inset-0 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-20 ${
            isBlackFilament ? 'bg-white/90' : 'bg-black/90'
          }`}
        >
          <div
            className={`w-8 h-8 border-2 rounded-full animate-spin ${
              isBlackFilament ? 'border-zinc-300 border-t-black' : 'border-zinc-700 border-t-white'
            }`}
          />
          <span className={`text-xs font-mono ${isBlackFilament ? 'text-zinc-700' : 'text-zinc-300'}`}>
            Processing 3D Mesh Geometry...
          </span>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div
          className={`absolute inset-0 backdrop-blur-sm flex items-center justify-center p-6 text-center z-20 ${
            isBlackFilament ? 'bg-white/90' : 'bg-black/90'
          }`}
        >
          <p className="text-red-500 text-xs font-mono">{error}</p>
        </div>
      )}

      {/* Top-Left: Bounding Box Dimensions */}
      {boundingBox && file && (
        <div
          className={`absolute top-4 left-4 z-20 backdrop-blur-md px-3 py-1.5 rounded border text-xs font-mono flex items-center gap-2 pointer-events-auto transition-colors ${
            isBlackFilament
              ? 'bg-white/90 border-zinc-300 text-zinc-600 shadow-sm'
              : 'bg-black/80 border-zinc-800 text-zinc-400'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full pulse-dot ${
              isBlackFilament ? 'bg-zinc-800' : 'bg-zinc-400'
            }`}
          />
          <span>
            <strong className={isBlackFilament ? 'text-black' : 'text-white'}>{boundingBox.x}</strong> ×{' '}
            <strong className={isBlackFilament ? 'text-black' : 'text-white'}>{boundingBox.y}</strong> ×{' '}
            <strong className={isBlackFilament ? 'text-black' : 'text-white'}>{boundingBox.z}</strong> mm
          </span>
        </div>
      )}

      {/* Top-Right: File Name & Change File button */}
      {file && (
        <div
          className={`absolute top-4 right-4 z-20 backdrop-blur-md px-3 py-1.5 rounded border text-xs font-mono flex items-center gap-3 pointer-events-auto transition-colors ${
            isBlackFilament
              ? 'bg-white/90 border-zinc-300 text-zinc-600 shadow-sm'
              : 'bg-black/80 border-zinc-800 text-zinc-400'
          }`}
        >
          <span className="truncate max-w-[180px] sm:max-w-[260px]">
            File: <strong className={isBlackFilament ? 'text-black font-semibold' : 'text-white font-normal'}>{file.name}</strong>
          </span>
          {onChangeFile && (
            <button
              type="button"
              onClick={onChangeFile}
              className={`underline underline-offset-4 transition-colors ${
                isBlackFilament ? 'text-zinc-600 hover:text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Change File
            </button>
          )}
        </div>
      )}

      {/* Bottom-Right: Wireframe Toggle Button ON PREVIEW */}
      {file && (
        <div className="absolute bottom-4 right-4 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsWireframe(!isWireframe)}
            className={`text-xs font-mono px-3 py-1.5 rounded border transition-colors ${
              isBlackFilament
                ? 'bg-white/90 hover:bg-zinc-100 border-zinc-300 text-zinc-800 hover:text-black shadow-sm'
                : 'bg-black/80 hover:bg-zinc-800 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            {isWireframe ? 'Shaded View' : 'Wireframe'}
          </button>
        </div>
      )}
    </div>
  );
}
