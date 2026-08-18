import { parseSTLBuffer } from '../lib/stl-parser';
import { parseGcodeHeader, runSecureSlice } from '../lib/slicer';
import { calculateQueueWaitTime } from '../lib/queue-calculator';
import { calculateShippingCost } from '../lib/shipping-calculator';
import { verifyAdminRequest } from '../lib/admin-auth';
import { getPricingForUser, DEFAULT_PRICING_SETTINGS } from '../lib/pricing';
import { Printer, Order } from '../lib/supabase/types';

function generateCubeSTLBuffer(dx = 20, dy = 30, dz = 40): Buffer {
  const triangleCount = 12;
  const bufferLength = 84 + triangleCount * 50;
  const buf = Buffer.alloc(bufferLength);

  buf.write('Binary STL Test Cube', 0, 'utf8');
  buf.writeUInt32LE(triangleCount, 84 - 4);

  const vertices = [
    [0, 0, 0], [dx, 0, 0], [dx, dy, 0],
    [0, 0, 0], [dx, dy, 0], [0, dy, 0],
    [0, 0, dz], [dx, 0, dz], [dx, dy, dz],
    [0, 0, dz], [dx, dy, dz], [0, dy, dz],
  ];

  let offset = 84;
  for (let i = 0; i < triangleCount; i++) {
    buf.writeFloatLE(0, offset);
    buf.writeFloatLE(0, offset + 4);
    buf.writeFloatLE(1, offset + 8);
    offset += 12;

    const v1 = vertices[(i * 3) % vertices.length];
    const v2 = vertices[(i * 3 + 1) % vertices.length];
    const v3 = vertices[(i * 3 + 2) % vertices.length];

    buf.writeFloatLE(v1[0], offset);
    buf.writeFloatLE(v1[1], offset + 4);
    buf.writeFloatLE(v1[2], offset + 8);

    buf.writeFloatLE(v2[0], offset + 12);
    buf.writeFloatLE(v2[1], offset + 16);
    buf.writeFloatLE(v2[2], offset + 20);

    buf.writeFloatLE(v3[0], offset + 24);
    buf.writeFloatLE(v3[1], offset + 28);
    buf.writeFloatLE(v3[2], offset + 32);

    offset += 36 + 2;
  }

  return buf;
}

async function main() {
  console.log('=== STARTING 3D PRINTING BACKEND TEST SUITE (SLICER PRESET & PRICING BREAKDOWN FIXES) ===\n');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    totalTests++;
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`❌ FAIL: ${testName} - ${detail || ''}`);
    }
  }

  // -------------------------------------------------------------
  // TEST 1: STL Parser Bounding Box & Presets Scaling
  // -------------------------------------------------------------
  console.log('--- TEST 1: STL Parser Bounding Box & Presets ---');
  const cubeBuffer = generateCubeSTLBuffer(100, 150, 200);

  const normalMesh = parseSTLBuffer(cubeBuffer, 25, 'NORMAL');
  const precisionMesh = parseSTLBuffer(cubeBuffer, 25, 'PRECISION');
  const heavyInfillMesh = parseSTLBuffer(cubeBuffer, 70, 'NORMAL');

  assert(
    normalMesh.boundingBox.max_x === 100 && normalMesh.boundingBox.max_y === 150 && normalMesh.boundingBox.max_z === 200,
    'STL Parser extracts correct max bounding box (100 x 150 x 200 mm)'
  );

  assert(
    precisionMesh.estimatedPrintTimeSeconds > normalMesh.estimatedPrintTimeSeconds,
    'Precision quality (0.12mm layer height) scales print duration longer than Normal (0.20mm)',
    `Normal: ${normalMesh.estimatedPrintTimeSeconds}s, Precision: ${precisionMesh.estimatedPrintTimeSeconds}s`
  );

  assert(
    heavyInfillMesh.estimatedWeightGrams > normalMesh.estimatedWeightGrams,
    'Heavy Duty 70% infill increases calculated weight over Standard 25% infill',
    `Standard: ${normalMesh.estimatedWeightGrams}g, Heavy: ${heavyInfillMesh.estimatedWeightGrams}g`
  );

  // -------------------------------------------------------------
  // TEST 2: Dynamic Dual Pricing & Minimum Fee Breakdown
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Dynamic Dual Pricing & Minimum Fee Breakdown ---');

  const smallWeightOrder = getPricingForUser('student@svyasa-sas.edu.in', 'NORMAL', 2, DEFAULT_PRICING_SETTINGS); // 2g * ₹4 = ₹8 raw
  assert(
    smallWeightOrder.rawCalculatedCost === 8.0 && smallWeightOrder.isMinimumFeeApplied === true && smallWeightOrder.calculatedPrintCost === 30.0,
    'Small weight order (<₹30 raw cost) triggers transparent minimum fee of ₹30',
    `Raw: ₹${smallWeightOrder.rawCalculatedCost}, Final: ₹${smallWeightOrder.calculatedPrintCost}`
  );

  const largeWeightOrder = getPricingForUser('student@svyasa-sas.edu.in', 'NORMAL', 25, DEFAULT_PRICING_SETTINGS); // 25g * ₹4 = ₹100 raw
  assert(
    largeWeightOrder.rawCalculatedCost === 100.0 && largeWeightOrder.isMinimumFeeApplied === false && largeWeightOrder.calculatedPrintCost === 100.0,
    'Large weight order (>₹30 raw cost) applies raw weight cost without minimum fee badge',
    `Raw: ₹${largeWeightOrder.rawCalculatedCost}, Final: ₹${largeWeightOrder.calculatedPrintCost}`
  );

  // -------------------------------------------------------------
  // TEST 3: Secure Slicer Engine Execution with Bambu Flags
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: Secure Slicer Engine Execution ---');
  const sliceResult = await runSecureSlice({
    stlBuffer: cubeBuffer,
    originalFilename: 'test_cube.stl',
    infillDensityPercent: 70,
    qualityPreset: 'PRECISION',
  });

  assert(
    sliceResult.weightGrams > 0,
    'Slicer engine processes model with Precision (0.12mm) and 70% infill flags',
    `Weight: ${sliceResult.weightGrams}g`
  );

  console.log(`\n===============================================`);
  console.log(`TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log(`===============================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Test runner exception:', err);
  process.exit(1);
});
