export interface ParsedMeshResult {
  boundingBox: {
    max_x: number;
    max_y: number;
    max_z: number;
    min_x: number;
    min_y: number;
    min_z: number;
  };
  volumeCm3: number;
  estimatedWeightGrams: number;
  estimatedPrintTimeSeconds: number;
  triangleCount: number;
}

export function parseSTLBuffer(
  buffer: Buffer,
  infillDensityPercent: number = 25,
  qualityPreset: 'NORMAL' | 'PRECISION' = 'NORMAL'
): ParsedMeshResult {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let totalVolumeCm3 = 0;
  let triangleCount = 0;

  const isAscii = buffer.toString('utf8', 0, 80).toLowerCase().includes('solid');

  if (isAscii && !buffer.toString('utf8', 0, 500).includes('\0')) {
    const text = buffer.toString('utf8');
    const vertexRegex = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g;
    let match;
    const currentTriangle: [number, number, number][] = [];

    while ((match = vertexRegex.exec(text)) !== null) {
      const x = parseFloat(match[1]);
      const y = parseFloat(match[2]);
      const z = parseFloat(match[3]);

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;

      currentTriangle.push([x, y, z]);

      if (currentTriangle.length === 3) {
        triangleCount++;
        const [p1, p2, p3] = currentTriangle;
        const v321 = p3[0] * p2[1] * p1[2];
        const v231 = p2[0] * p3[1] * p1[2];
        const v312 = p3[0] * p1[1] * p2[2];
        const v132 = p1[0] * p3[1] * p2[2];
        const v213 = p2[0] * p1[1] * p3[2];
        const v123 = p1[0] * p2[1] * p3[2];
        totalVolumeCm3 += (-v321 + v231 + v312 - v132 - v213 + v123) / 6.0;
        currentTriangle.length = 0;
      }
    }
  } else {
    if (buffer.length < 84) {
      throw new Error('Invalid STL file: Buffer too small');
    }

    triangleCount = buffer.readUInt32LE(84 - 4);
    let offset = 84;

    for (let i = 0; i < triangleCount && offset + 50 <= buffer.length; i++) {
      offset += 12;

      const p1x = buffer.readFloatLE(offset);
      const p1y = buffer.readFloatLE(offset + 4);
      const p1z = buffer.readFloatLE(offset + 8);

      const p2x = buffer.readFloatLE(offset + 12);
      const p2y = buffer.readFloatLE(offset + 16);
      const p2z = buffer.readFloatLE(offset + 20);

      const p3x = buffer.readFloatLE(offset + 24);
      const p3y = buffer.readFloatLE(offset + 28);
      const p3z = buffer.readFloatLE(offset + 32);

      offset += 36 + 2;

      minX = Math.min(minX, p1x, p2x, p3x);
      maxX = Math.max(maxX, p1x, p2x, p3x);
      minY = Math.min(minY, p1y, p2y, p3y);
      maxY = Math.max(maxY, p1y, p2y, p3y);
      minZ = Math.min(minZ, p1z, p2z, p3z);
      maxZ = Math.max(maxZ, p1z, p2z, p3z);

      const v321 = p3x * p2y * p1z;
      const v231 = p2x * p3y * p1z;
      const v312 = p3x * p1y * p2z;
      const v132 = p1x * p3y * p2z;
      const v213 = p2x * p1y * p3z;
      const v123 = p1x * p2y * p3z;
      totalVolumeCm3 += (-v321 + v231 + v312 - v132 - v213 + v123) / 6.0;
    }
  }

  if (!isFinite(minX)) {
    minX = 0; maxX = 10;
    minY = 0; maxY = 10;
    minZ = 0; maxZ = 10;
  }

  const dx = Math.abs(maxX - minX);
  const dy = Math.abs(maxY - minY);
  const dz = Math.abs(maxZ - minZ);

  const volumeCm3 = Math.abs(totalVolumeCm3) / 1000.0;
  const plaDensityGramsPerCm3 = 1.24;

  // Scale weight by infill density % (baseline 30% shell + 70% infill fraction)
  const effectiveInfillFactor = Math.min(1.0, Math.max(0.1, (infillDensityPercent / 100) * 0.7 + 0.3));
  const estimatedWeightGrams = Math.round(Math.max(1, volumeCm3 * plaDensityGramsPerCm3 * effectiveInfillFactor) * 100) / 100;

  // Print speed & layer height multiplier
  // 0.12mm precision takes ~1.65x print time vs 0.20mm normal + Bambu silent mode
  const speedMultiplier = qualityPreset === 'PRECISION' ? 1.65 : 1.0;
  const baseSecondsPerGram = 45;
  const estimatedPrintTimeSeconds = Math.round((estimatedWeightGrams * baseSecondsPerGram * speedMultiplier) + 240);

  return {
    boundingBox: {
      max_x: Math.round(dx * 100) / 100,
      max_y: Math.round(dy * 100) / 100,
      max_z: Math.round(dz * 100) / 100,
      min_x: Math.round(minX * 100) / 100,
      min_y: Math.round(minY * 100) / 100,
      min_z: Math.round(minZ * 100) / 100,
    },
    volumeCm3: Math.round(volumeCm3 * 100) / 100,
    estimatedWeightGrams,
    estimatedPrintTimeSeconds,
    triangleCount,
  };
}
